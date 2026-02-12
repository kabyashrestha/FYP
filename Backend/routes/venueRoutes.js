const express = require("express");
const {
  getPublicVenues,
  getPublicCategories,
  getPublicVenueDetails,
  getVenueAvailability,
} = require("../controllers/venueController");

const router = express.Router();

// Public routes for website
router.get("/", getPublicVenues);
router.get("/categories", getPublicCategories);
router.get("/:venueId/availability", getVenueAvailability);
router.get("/:venueId", getPublicVenueDetails);

module.exports = router;

