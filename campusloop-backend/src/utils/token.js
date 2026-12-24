const jwt = require("jsonwebtoken");
const env = require("../config/env");

const generateAccessToken = (student) => {
  return jwt.sign(
    {
      role: student.role,
      tokenType: "access",
    },
    env.JWT_ACCESS_SECRET,
    {
      subject: student._id.toString(),
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      algorithm: "HS256",
    }
  );
};

module.exports = {
  generateAccessToken,
};