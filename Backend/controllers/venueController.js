const Venue = require("../models/Venue");
const VenueCategory = require("../models/VenueCategory");

// Public: list venues for website – all stored venues, visible to everyone (no auth, no filter)
const getPublicVenues = async (req, res) => {
  try {
    const { city, categoryId } = req.query;

    const filter = {};
    if (city) filter.city = city;
    if (categoryId) filter.category = categoryId;

    const venues = await Venue.find(filter)
      .populate("category", "name icon")
      .populate("vendor", "name email")
      .sort({ createdAt: -1 })
      .lean();

    res.json(Array.isArray(venues) ? venues : []);
  } catch (error) {
    console.error("Public venues error:", error);
    res.status(500).json({ message: "Error fetching venues" });
  }
};

// Public: list active categories for website filters
const getPublicCategories = async (req, res) => {
  try {
    const categories = await VenueCategory.find({ isActive: true }).sort({ name: 1 });
    res.json(categories);
  } catch (error) {
    console.error("Public categories error:", error);
    res.status(500).json({ message: "Error fetching categories" });
  }
};

// Public: venue details by id for website
const getPublicVenueDetails = async (req, res) => {
  try {
    const { venueId } = req.params;

    const venue = await Venue.findOne({ _id: venueId })
      .populate("category", "name icon")
      .populate("vendor", "name email phone")
      .lean();

    if (!venue) return res.status(404).json({ message: "Venue not found" });

    res.json(venue);
  } catch (error) {
    res.status(500).json({ message: "Error fetching venue" });
  }
};

module.exports = { getPublicVenues, getPublicCategories, getPublicVenueDetails };

