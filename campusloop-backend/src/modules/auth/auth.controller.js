const {
  registerStudent,
  loginStudent,
  refreshStudentSession,
  revokeStudentSession,
  revokeAllStudentSessions,
} = require("./auth.service");

const {
  getRefreshCookieOptions,
  getClearRefreshCookieOptions,
} = require("../../utils/cookie");

const env = require("../../config/env");
const Student = require("../students/student.model");
const ApiError = require("../../utils/ApiError");

const register = async (req, res) => {
  const student = await registerStudent(req.body);

  return res.status(201).json({
    success: true,
    message: "Student registered successfully",
    data: {
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
      },
    },
  });
};

const login = async (req, res) => {
  const { student, accessToken, refreshToken, sessionExpiresAt } =
    await loginStudent(req.body, {
      userAgent: req.get("user-agent"),
    });

  res.cookie(
    "campusloopRefreshToken",
    refreshToken,
    getRefreshCookieOptions(sessionExpiresAt),
  );

  return res.status(200).json({
    success: true,
    message: "Login successful",

    data: {
      accessToken,
      tokenType: "Bearer",
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,

      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        role: student.role,
        collegeId: student.collegeId,
        emailVerified: student.emailVerified,
      },
    },
  });
};

const refresh = async (req, res) => {
  const refreshToken = req.cookies?.campusloopRefreshToken;

  const {
    student,
    accessToken,
    refreshToken: newRefreshToken,
    sessionExpiresAt,
  } = await refreshStudentSession(refreshToken);

  // Replace old refresh token cookie
  res.cookie(
    "campusloopRefreshToken",
    newRefreshToken,
    getRefreshCookieOptions(sessionExpiresAt),
  );

  return res.status(200).json({
    success: true,
    message: "Token refreshed successfully",

    data: {
      accessToken,
      tokenType: "Bearer",
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,

      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        role: student.role,
      },
    },
  });
};

const getMe = async (req, res) => {
  const student = await Student.findById(req.user.id).select(
    "name email collegeId role emailVerified avatarUrl accountStatus createdAt",
  );

  if (!student) {
    throw new ApiError(404, "Student not found");
  }

  return res.status(200).json({
    success: true,
    message: "Student profile fetched successfully",
    data: {
      student,
    },
  });
};

const logout = async (req, res) => {
  await revokeStudentSession(req.user.id, req.user.sessionId);

  // Clear refresh token cookie
  res.clearCookie("campusloopRefreshToken", getClearRefreshCookieOptions());

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

const logoutAll = async (req, res) => {
  const sessionsRevoked = await revokeAllStudentSessions(req.user.id);

  // Clear current device's refresh token cookie
  res.clearCookie("campusloopRefreshToken", getClearRefreshCookieOptions());
getClearRefreshCookieOptions
  return res.status(200).json({
    success: true,
    message: "Logged out from all devices successfully",
    data: {
      sessionsRevoked,
    },
  });
};

module.exports = { register, login, refresh, getMe, logout, logoutAll };
