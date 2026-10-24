
const express = require("express");
const rateLimit = require("express-rate-limit");

const {
  adminLogin,
} = require("../controllers/auth.controller");

const router = express.Router();

// Limit repeated login attempts per IP address
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again in 15 minutes.",
  },
});

router.post("/login", loginLimiter, adminLogin);

module.exports = router;
