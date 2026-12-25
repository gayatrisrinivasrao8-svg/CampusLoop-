const jwt = require("jsonwebtoken");

const env = require("../config/env");
const ApiError = require("../utils/ApiError");


const authenticate = (req, res, next) => {

  // Step 1: Get authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next(
      new ApiError(401, "Access token is required")
    );
  }

  // Step 2: Extract Bearer token
  const match = authHeader.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return next(
      new ApiError(401, "Invalid authorization format")
    );
  }

  const token = match[1];

  // Step 3: Verify JWT
  let decoded;

  try {
    decoded = jwt.verify(
      token,
      env.JWT_ACCESS_SECRET,
      {
        algorithms: ["HS256"],
      }
    );
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return next(
        new ApiError(401, "Access token has expired")
      );
    }

    return next(
      new ApiError(401, "Invalid access token")
    );
  }

  // Step 4: Validate token payload
  if (
    !decoded.sub ||
    decoded.tokenType !== "access" ||
    !["student", "admin"].includes(decoded.role)
  ) {
    return next(
      new ApiError(401, "Invalid access token")
    );
  }

  // Step 5: Attach authenticated student to request
  req.user = {
    id: decoded.sub,
    role: decoded.role,
  };

  // Step 6: Continue to next middleware/controller
  next();
};

module.exports = { authenticate };