const express = require("express");
const {
  getPublicVenues,
  getPublicCategories,
  getPublicVenueDetails,
} = require("../controllers/venueController");

const router = express.Router();

// Public routes for website
router.get("/", getPublicVenues);
router.get("/categories", getPublicCategories);
router.get("/:venueId", getPublicVenueDetails);

module.exports = router;

