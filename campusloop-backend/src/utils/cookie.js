const env = require("../config/env");

const getRefreshCookieOptions = (expiresAt) => {
  const sameSite = env.COOKIE_SAME_SITE;

  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production" || sameSite === "none",
    sameSite,
    expires: expiresAt,
    path: "/api/v1/auth",
  };
};

const getClearRefreshCookieOptions = () => {
  const sameSite = env.COOKIE_SAME_SITE;

  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production" || sameSite === "none",
    sameSite,
    path: "/api/v1/auth",
  };
};

module.exports = {
  getRefreshCookieOptions,
  getClearRefreshCookieOptions,
};