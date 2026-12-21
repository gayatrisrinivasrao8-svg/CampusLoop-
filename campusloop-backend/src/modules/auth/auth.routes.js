const express = require("express");

const { registerSchema } = require("./auth.validation");
const { validate } = require("../../middleware/validate.middleware");
const { register } = require("./auth.controller");
const asyncHandler = require("../../utils/asynchandler");

const router = express.Router();

router.post("/register", validate(registerSchema), asyncHandler(register));

module.exports = router;
