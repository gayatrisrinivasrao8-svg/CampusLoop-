const argon2 = require("argon2");
const Student = require("../students/student.model");
const jwt = require("jsonwebtoken");
const Session = require("../sessions/session.model");

const ApiError = require("../../utils/ApiError");
const env = require("../../config/env");

const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  tokenHashMatches,
  getTokenExpiryDate,
} = require("../../utils/token");

const registerStudent = async (userData) => {
  const { name, email, password, collegeId } = userData;

  //is exists
  const existingStudent = await Student.findOne({ email });

  if (existingStudent) {
    const error = new Error("Student with this email already exists");
    error.statusCode = 409;

    throw error;
  }

  //hash the password
  const passwordHash = await argon2.hash(password);

  //create account
  const student = await Student.create({
    name,
    email,
    passwordHash,
    collegeId,
  });

  return student;
};

const loginStudent = async ({ email, password }, metadata = {}) => {
  // Find student and retrieve password hash
  const student = await Student.findOne({ email }).select("+passwordHash");

  if (!student) {
    throw new ApiError(401, "Invalid email or password");
  }

  // Check account status
  if (student.accountStatus !== "active") {
    throw new ApiError(403, "Your account has been suspended");
  }

  // Verify password
  const isPasswordValid = await argon2.verify(student.passwordHash, password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  // Update last login
  const now = new Date();

  student.lastLoginAt = now;
  await student.save();

  // Create new session document
  const session = new Session({
    studentId: student._id,
    userAgent: metadata.userAgent || null,
    lastUsedAt: now,
  });

  // Generate refresh token using session ID
  const refreshToken = generateRefreshToken(student, session._id);

  // Store only the token hash
  session.refreshTokenHash = hashToken(refreshToken);
  session.expiresAt = getTokenExpiryDate(refreshToken);

  await session.save();

  // Generate access token
  const accessToken = generateAccessToken(student, session._id);

  return {
    student,
    accessToken,
    refreshToken,
    sessionExpiresAt: session.expiresAt,
  };
};

const refreshStudentSession = async (refreshToken) => {
  if (!refreshToken) {
    throw new ApiError(401, "Refresh token is required");
  }

  // Verify refresh JWT
  let decoded;

  try {
    decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  // Validate token payload
  if (decoded.tokenType !== "refresh" || !decoded.sub || !decoded.sid) {
    throw new ApiError(401, "Invalid refresh token");
  }

  // Find the associated session
  const session = await Session.findOne({
    _id: decoded.sid,
    studentId: decoded.sub,
  }).select("+refreshTokenHash");

  if (!session || session.revokedAt || session.expiresAt <= new Date()) {
    throw new ApiError(401, "Session is invalid or expired");
  }

  const now = new Date();

  // Verify that this is the currently stored refresh token
  const tokenMatches = tokenHashMatches(session.refreshTokenHash, refreshToken);

  if (!tokenMatches) {
    // Possible refresh-token reuse
    session.revokedAt = now;

    await session.save();

    throw new ApiError(401, "Refresh token reuse detected. Please login again");
  }

  // Find student
  const student = await Student.findById(decoded.sub);

  if (!student || student.accountStatus !== "active") {
    session.revokedAt = now;
    await session.save();

    throw new ApiError(401, "Student session is no longer valid");
  }

  // Generate new tokens
  const newRefreshToken = generateRefreshToken(student, session._id);

  const newAccessToken = generateAccessToken(student, session._id);

  const newRefreshTokenHash = hashToken(newRefreshToken);

  const newExpiryDate = getTokenExpiryDate(newRefreshToken);

  // Atomically replace the old token hash
  const updatedSession = await Session.findOneAndUpdate(
    {
      _id: session._id,
      studentId: student._id,
      refreshTokenHash: hashToken(refreshToken),
      revokedAt: null,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        refreshTokenHash: newRefreshTokenHash,
        expiresAt: newExpiryDate,
        lastUsedAt: now,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!updatedSession) {
    // Another request may already have rotated this token.
    // Revoke the session as a precaution against token reuse.
    await Session.updateOne(
      {
        _id: session._id,
        revokedAt: null,
      },
      {
        $set: { revokedAt: now },
      },
    );

    throw new ApiError(
      401,
      "Refresh token is no longer valid. Please login again",
    );
  }

  return {
    student,
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    sessionExpiresAt: newExpiryDate,
  };
};

// Logout from current device
const revokeStudentSession = async (studentId, sessionId) => {
  const result = await Session.updateOne(
    {
      _id: sessionId,
      studentId: studentId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );

  return result.modifiedCount > 0;
};

// Logout from all devices
const revokeAllStudentSessions = async (studentId) => {
  const result = await Session.updateMany(
    {
      studentId: studentId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );

  return result.modifiedCount;
};

module.exports = {
  registerStudent,
  loginStudent,
  refreshStudentSession,
  revokeStudentSession,
  revokeAllStudentSessions,
};
