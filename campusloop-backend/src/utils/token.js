const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const env = require("../config/env");

const generateAccessToken = (student, sessionId) => {
  return jwt.sign(
    {
      role: student.role,
      tokenType: "access",
      sid: sessionId.toString(),
    },
    env.JWT_ACCESS_SECRET,
    {
      subject: student._id.toString(),
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      algorithm: "HS256",
    },
  );
};

// Generate refresh token
const generateRefreshToken = (student, sessionId) => {
  return jwt.sign(
    {
      role: student.role,
      tokenType: "refresh",
      sid: sessionId.toString(),
    },
    env.JWT_REFRESH_SECRET,
    { 
      subject: student._id.toString(),
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
      algorithm: "HS256",
      jwtid: crypto.randomUUID(),
    },
  );
};

// Hash refresh token before storing it

const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// Compare token hash safely

const tokenHashMatches = (storedHash, token) => {
  if (!storedHash) return false;

  const storedBuffer = Buffer.from(storedHash, "hex");
  const incomingBuffer = Buffer.from(hashToken(token), "hex");

  return (
    storedBuffer.length === incomingBuffer.length &&
    crypto.timingSafeEqual(storedBuffer, incomingBuffer)
  );
};

// Get expiry date from a JWT we just generated
const getTokenExpiryDate = (token) => {
  const decoded = jwt.decode(token);

  if (!decoded || !decoded.exp) {
    throw new Error("Unable to determine token expiry");
  }

  return new Date(decoded.exp * 1000);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  tokenHashMatches,
  getTokenExpiryDate,
};
