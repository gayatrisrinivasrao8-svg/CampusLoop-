const express = require("express");

const { registerSchema } = require("./auth.validation");
const { validate } = require("../../middleware/validate.middleware");
const { register } = require("./auth.controller");

const router = express.Router();

router.post("/register", validate(registerSchema),register);

module.exports = router;
