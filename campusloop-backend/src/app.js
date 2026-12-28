const express = require("express");
const authRoutes = require("./modules/auth/auth.routes");
const errorHandler = require("../src/middleware/error.middleware");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const env = require("./config/env")

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use("/api/v1/auth", authRoutes);

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

app.get("/", (req, res) => {
  res.send("hello world!!!!");
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

//centralized error handler (always last)
app.use(errorHandler);

module.exports = app;
