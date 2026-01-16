const express = require("express");
const passport = require("passport");
const { register, login, googleCallback, getMe } = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Local auth routes (email/password)
router.post("/register", register);
router.post("/login", login);

// Start Google OAuth
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

// Google OAuth callback
router.get(
  "/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: "/login" }),
  googleCallback
);

// Get current user (protected route)
router.get("/me", authMiddleware, getMe);

module.exports = router;
