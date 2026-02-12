const Venue = require("../models/Venue");
const VenueCategory = require("../models/VenueCategory");
const Booking = require("../models/Booking");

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

// Public: real-time availability for a venue on a date (by capacity)
const getVenueAvailability = async (req, res) => {
  try {
    const { venueId } = req.params;
    const dateStr = req.query.date;

    if (!dateStr) {
      return res.status(400).json({ message: "Query parameter 'date' (YYYY-MM-DD) is required" });
    }

    const normalizedDate = dateStr.slice(0, 10);
    const venue = await Venue.findById(venueId).select("capacity name").lean();
    if (!venue) return res.status(404).json({ message: "Venue not found" });

    const capacity = Number(venue.capacity) || 0;
    const start = new Date(normalizedDate + "T00:00:00.000Z");
    if (isNaN(start.getTime())) {
      return res.status(400).json({ message: "Invalid date format. Use YYYY-MM-DD." });
    }
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

    const result = await Booking.aggregate([
      {
        $match: {
          venue: venue._id,
          eventDate: { $gte: start, $lt: end },
          status: { $in: ["pending", "confirmed", "completed"] },
        },
      },
      { $group: { _id: null, totalBooked: { $sum: { $ifNull: ["$guestCount", 0] } } } },
    ]);

    const totalBooked = result[0] ? result[0].totalBooked : 0;
    const remaining = Math.max(0, capacity - totalBooked);

    res.json({
      venueId,
      date: normalizedDate,
      capacity,
      totalBooked,
      remaining,
      available: remaining > 0,
    });
  } catch (error) {
    console.error("Venue availability error:", error);
    res.status(500).json({ message: "Error fetching availability" });
  }
};

module.exports = { getPublicVenues, getPublicCategories, getPublicVenueDetails, getVenueAvailability };

