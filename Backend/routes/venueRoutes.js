const express = require("express");
const jwt = require("jsonwebtoken");
const {
  getPublicVenues,
  getPublicCategories,
  getPublicVenueDetails,
  getVenueAvailability,
  getVenueReviews,
  getLatestReviews,
  createVenueReview,
  getPopularVenues,
} = require("../controllers/venueController");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "lumina_fallback_secret_2024";

// For review POST: never reject with 401 – invalid/expired token is treated as guest
const optionalAuthReview = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    req.user = null;
    return next();
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
  } catch (_) {
    req.user = null;
  }
  next();
};

// Public routes for website
router.get("/", getPublicVenues);
router.get("/categories", getPublicCategories);
router.get("/reviews/latest", getLatestReviews);
router.get("/popular", getPopularVenues);
router.get("/:venueId/availability", getVenueAvailability);
router.get("/:venueId/reviews", getVenueReviews);
router.post("/:venueId/reviews", optionalAuthReview, createVenueReview);
router.get("/:venueId", getPublicVenueDetails);

module.exports = router;

