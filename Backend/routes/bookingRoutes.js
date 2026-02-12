const express = require("express");
const { createBooking } = require("../controllers/bookingController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// GET /api/bookings - health check (confirm booking API is mounted)
router.get("/", (req, res) => {
  res.json({ ok: true, message: "Booking API. Use POST /api/bookings to create a booking." });
});

// Optional auth: attach user to req if token present
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authMiddleware(req, res, next);
  }
  req.user = null;
  next();
};

router.post("/", optionalAuth, createBooking);

module.exports = router;
