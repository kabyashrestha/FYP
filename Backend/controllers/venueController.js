const Venue = require("../models/Venue");
const VenueCategory = require("../models/VenueCategory");
const Booking = require("../models/Booking");
const Review = require("../models/Review");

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

// GET /api/venues/:venueId/reviews - list reviews for a venue (public)
const getVenueReviews = async (req, res) => {
  try {
    const { venueId } = req.params;
    const venue = await Venue.findById(venueId).select("_id").lean();
    if (!venue) return res.status(404).json({ message: "Venue not found" });

    const reviews = await Review.find({ venue: venueId })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .lean();

    const withReviewerName = reviews.map((r) => ({
      _id: r._id,
      venue: r.venue,
      user: r.user,
      rating: r.rating,
      reviewText: r.reviewText,
      reviewerName: r.reviewerName || (r.user && r.user.name) || "Guest",
      createdAt: r.createdAt,
    }));

    const stats = await Review.aggregate([
      { $match: { venue: venue._id } },
      { $group: { _id: null, averageRating: { $avg: "$rating" }, totalReviews: { $sum: 1 } } },
    ]);
    const averageRating = stats[0] ? Math.round(stats[0].averageRating * 10) / 10 : 0;
    const totalReviews = stats[0] ? stats[0].totalReviews : 0;

    res.json({ reviews: withReviewerName, averageRating, totalReviews });
  } catch (error) {
    console.error("Get venue reviews error:", error);
    res.status(500).json({ message: "Error fetching reviews" });
  }
};

// GET /api/venues/reviews/latest - latest N reviews across all venues (for home page)
const getLatestReviews = async (req, res) => {
  try {
    const limit = Math.min(10, Math.max(1, parseInt(req.query.limit, 10) || 3));
    const reviews = await Review.find()
      .populate("user", "name")
      .populate("venue", "name")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const list = reviews.map((r) => ({
      _id: r._id,
      rating: r.rating,
      reviewText: r.reviewText,
      reviewerName: r.reviewerName || (r.user && r.user.name) || "Guest",
      venueName: r.venue && r.venue.name ? r.venue.name : null,
      createdAt: r.createdAt,
    }));

    res.json({ reviews: list });
  } catch (error) {
    console.error("Get latest reviews error:", error);
    res.status(500).json({ message: "Error fetching reviews" });
  }
};

// GET /api/venues/popular - active venues sorted by booking count
// Used by Home page "Most Popular Venues"
const getPopularVenues = async (req, res) => {
  try {
    const limit = Math.min(12, Math.max(1, parseInt(req.query.limit, 10) || 8));

    // Count bookings per venue
    const bookingStats = await Booking.aggregate([
      {
        $match: {
          status: { $in: ["pending", "confirmed", "completed"] },
        },
      },
      {
        $group: {
          _id: "$venue",
          totalBookings: { $sum: 1 },
          totalGuests: { $sum: { $ifNull: ["$guestCount", 0] } },
        },
      },
    ]);

    const statsMap = new Map(
      bookingStats.map((s) => [
        String(s._id),
        { totalBookings: s.totalBookings, totalGuests: s.totalGuests },
      ])
    );

    // Keep consistent with public venue listing behavior (exclude only explicitly inactive)
    const venues = await Venue.find({ isActive: { $ne: false } })
      .select("name images city capacity pricePerDay isActive isApproved")
      .lean();

    const list = venues
      .map((v) => {
        const stats = statsMap.get(String(v._id)) || { totalBookings: 0, totalGuests: 0 };
        return {
          _id: v._id,
          name: v.name,
          city: v.city,
          image: Array.isArray(v.images) && v.images.length > 0 ? v.images[0] : null,
          totalBookings: stats.totalBookings,
          totalGuests: stats.totalGuests,
          capacity: Number(v.capacity) || 0,
          pricePerDay: Number(v.pricePerDay) || 0,
        };
      })
      .sort((a, b) => b.totalBookings - a.totalBookings || b.totalGuests - a.totalGuests || a.name.localeCompare(b.name))
      .filter((v) => v.image) // ensure we can show cover image
      .slice(0, limit);

    res.json({ venues: list });
  } catch (error) {
    console.error("Get popular venues error:", error);
    res.status(500).json({ message: "Error fetching popular venues" });
  }
};

// POST /api/venues/:venueId/reviews - add a review (optional auth; guest can send reviewerName)
const createVenueReview = async (req, res) => {
  try {
    const { venueId } = req.params;
    const { rating, reviewText, reviewerName } = req.body || {};
    const userId = (req.user?.id ?? req.user?._id) || null;

    if (!venueId) {
      return res.status(400).json({ message: "Venue ID is required." });
    }

    const venue = await Venue.findById(venueId).select("_id").lean();
    if (!venue) {
      return res.status(404).json({ message: "Venue not found" });
    }

    const numRating = Math.min(5, Math.max(1, Number(rating) || 1));
    const name = (req.user && (req.user.name || req.user.email)) ? String(req.user.name || req.user.email).trim() : (reviewerName && String(reviewerName).trim()) || "Guest";

    const review = await Review.create({
      venue: venueId,
      user: userId || undefined,
      rating: numRating,
      reviewText: reviewText != null && String(reviewText).trim() ? String(reviewText).trim() : "",
      reviewerName: name,
    });

    const populated = await Review.findById(review._id).populate("user", "name").lean();
    res.status(201).json({
      success: true,
      message: "Thank you for your review!",
      review: {
        _id: populated._id,
        venue: populated.venue,
        user: populated.user,
        rating: populated.rating,
        reviewText: populated.reviewText,
        reviewerName: populated.reviewerName || (populated.user && populated.user.name) || "Guest",
        createdAt: populated.createdAt,
      },
    });
  } catch (error) {
    console.error("Create review error:", error);
    const message = error.message || (error.errors && Object.values(error.errors).map((e) => e.message).join(", ")) || "Error submitting review";
    res.status(500).json({ message });
  }
};

module.exports = {
  getPublicVenues,
  getPublicCategories,
  getPublicVenueDetails,
  getVenueAvailability,
  getVenueReviews,
  getLatestReviews,
  createVenueReview,
  getPopularVenues,
};

