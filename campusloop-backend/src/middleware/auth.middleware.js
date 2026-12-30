const jwt = require("jsonwebtoken");

const env = require("../config/env");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asynchandler");

const Session = require("../modules/sessions/session.model");

const authenticate = asyncHandler(async (req, res, next) => {
  // Step 1: Get authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new ApiError(401, "Access token is required");
  }

  // Step 2: Extract Bearer token
  const match = authHeader.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    throw new ApiError(401, "Invalid authorization format");
  }

  const token = match[1];

  // Step 3: Verify JWT
  let decoded;

  try {
    decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new ApiError(401, "Access token has expired");
    }

    throw new ApiError(401, "Invalid access token");
  }

  // Step 4: Validate token payload
  if (
    !decoded.sub ||
    !decoded.sid ||
    decoded.tokenType !== "access" ||
    !["student", "admin"].includes(decoded.role)
  ) {
    throw new ApiError(401, "Invalid access token");
  }

  // Step 5: Check whether session is still active
  const activeSession = await Session.exists({
    _id: decoded.sid,
    studentId: decoded.sub,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!activeSession) {
    throw new ApiError(
      401,
      "Session has been revoked or expired. Please login again.",
    );
  }

  // Step 6: Attach authenticated user information
  req.user = {
    id: decoded.sub,
    role: decoded.role,
    sessionId: decoded.sid,
  };

  // Step 7: Continue
  next();
});

module.exports = { authenticate };
