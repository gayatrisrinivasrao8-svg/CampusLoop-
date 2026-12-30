const express = require("express");

const { registerSchema, loginSchema } = require("./auth.validation");
const { validate } = require("../../middleware/validate.middleware");
const {
  register,
  login,
  refresh,
  getMe,
  logout,
  logoutAll,
} = require("./auth.controller");
const asyncHandler = require("../../utils/asynchandler");
const { authenticate } = require("../../middleware/auth.middleware");

const router = express.Router();

//Register
router.post("/register", validate(registerSchema), asyncHandler(register));

// Login
router.post("/login", validate(loginSchema), asyncHandler(login));

//refresh token
router.post("/refresh", asyncHandler(refresh));

//protection route
router.get("/me", authenticate, asyncHandler(getMe));

// Logout current device
router.post("/logout", authenticate, asyncHandler(logout));

// Logout all devices
router.post("/logout-all", authenticate, asyncHandler(logoutAll));

module.exports = router;
