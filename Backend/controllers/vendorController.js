const VendorApplication = require("../models/VendorApplication");
const User = require("../models/User");
const Venue = require("../models/Venue");
const VenueCategory = require("../models/VenueCategory");
const Booking = require("../models/Booking");
const path = require("path");
const mongoose = require("mongoose");

const API_BASE = process.env.API_BASE_URL || "http://127.0.0.1:3001";

// Store path relative to uploads dir for static serving: vendor-documents/filename
function getRelativeDocPath(fullPath) {
  const base = path.basename(fullPath);
  return `vendor-documents/${base}`;
}

// POST /api/vendor/apply - JWT required, multer single file
const submitApplication = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const { fullName, hotelOrVenueName, idNumber } = req.body;
    if (!fullName?.trim() || !hotelOrVenueName?.trim() || !idNumber?.trim()) {
      return res.status(400).json({
        message: "Full name, hotel/venue name, and ID number are required.",
      });
    }

    if (!req.file || !req.file.path) {
      return res.status(400).json({
        message: "Document photo is required.",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const existing = await VendorApplication.findOne({
      userId,
      status: "pending",
    });
    if (existing) {
      return res.status(400).json({
        message: "You already have a pending application.",
      });
    }

    const documentImagePath = getRelativeDocPath(req.file.path);
    const application = await VendorApplication.create({
      userId,
      fullName: fullName.trim(),
      hotelOrVenueName: hotelOrVenueName.trim(),
      idNumber: idNumber.trim(),
      documentImagePath,
      status: "pending",
      role: "vendor",
    });

    const docUrl = `${API_BASE}/uploads/${documentImagePath}`;
    res.status(201).json({
      message: "Application submitted successfully. We will review it shortly.",
      application: {
        _id: application._id,
        fullName: application.fullName,
        hotelOrVenueName: application.hotelOrVenueName,
        idNumber: application.idNumber,
        documentImagePath: docUrl,
        status: application.status,
        createdAt: application.createdAt,
      },
    });
  } catch (error) {
    console.error("Vendor apply error:", error);
    res.status(500).json({ message: "Error submitting application" });
  }
};

// ==================== VENDOR OWN VENUES (CRUD - own only) ====================
const getMyVenues = async (req, res) => {
  try {
    const vendorId = req.user?.id;
    if (!vendorId) return res.status(401).json({ message: "Authentication required" });

    const venues = await Venue.find({ vendor: vendorId })
      .populate("category", "name icon")
      .sort({ createdAt: -1 });
    res.json(venues);
  } catch (error) {
    console.error("Error fetching vendor venues:", error);
    res.status(500).json({ message: "Error fetching venues" });
  }
};

const createMyVenue = async (req, res) => {
  try {
    const vendorId = req.user?.id;
    if (!vendorId) return res.status(401).json({ message: "Authentication required" });

    const {
      name,
      description,
      address,
      city,
      category,
      capacity,
      pricePerDay,
      images: imagesRaw,
      amenities,
      contactPhone,
      contactEmail,
      mapLink,
    } = req.body;

    const normalizeUrlArray = (val) => {
      if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
      if (typeof val === "string") return val.split(",").map((s) => s.trim()).filter(Boolean);
      return [];
    };
    const images = normalizeUrlArray(imagesRaw);

    if (!name?.trim() || !address?.trim() || !city?.trim() || !capacity || !pricePerDay) {
      return res.status(400).json({
        message: "Missing required fields: name, address, city, capacity, pricePerDay",
      });
    }

    let categoryId = category;
    if (!categoryId) {
      let defaultCat = await VenueCategory.findOne({ name: "Uncategorized" });
      if (!defaultCat) {
        defaultCat = await VenueCategory.create({
          name: "Uncategorized",
          description: "Default category",
          icon: "🏷️",
          isActive: true,
        });
      }
      categoryId = String(defaultCat._id);
    }

    const catDoc = await VenueCategory.findById(categoryId);
    if (!catDoc) return res.status(400).json({ message: "Invalid category" });

    const venue = await Venue.create({
      name: name.trim(),
      description: description || "",
      address: address.trim(),
      city: city.trim(),
      category: categoryId,
      vendor: vendorId,
      capacity: Number(capacity),
      pricePerDay: Number(pricePerDay),
      images,
      amenities: Array.isArray(amenities) ? amenities : (typeof amenities === "string" ? amenities.split(",").map((s) => s.trim()).filter(Boolean) : []),
      contactPhone: contactPhone || "",
      contactEmail: contactEmail || "",
      mapLink: mapLink?.trim() || "",
      isApproved: false,
      isActive: true,
    });

    const created = await Venue.findById(venue._id)
      .populate("category", "name")
      .populate("vendor", "name email");
    res.status(201).json({ message: "Venue created. Pending admin approval.", venue: created });
  } catch (error) {
    console.error("Vendor create venue error:", error);
    res.status(500).json({ message: "Error creating venue" });
  }
};

const updateMyVenue = async (req, res) => {
  try {
    const vendorId = req.user?.id;
    const { venueId } = req.params;
    if (!vendorId) return res.status(401).json({ message: "Authentication required" });

    const venue = await Venue.findOne({ _id: venueId, vendor: vendorId });
    if (!venue) return res.status(404).json({ message: "Venue not found or access denied" });

    const allowed = [
      "name",
      "description",
      "address",
      "city",
      "capacity",
      "pricePerDay",
      "images",
      "amenities",
      "contactPhone",
      "contactEmail",
      "mapLink",
    ];
    const normalizeUrlArray = (val) => {
      if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
      if (typeof val === "string") return val.split(",").map((s) => s.trim()).filter(Boolean);
      return [];
    };
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        if (key === "capacity" || key === "pricePerDay") updates[key] = Number(req.body[key]);
        else if (key === "images" || key === "amenities") updates[key] = normalizeUrlArray(req.body[key]);
        else if (key === "mapLink") updates[key] = typeof req.body[key] === "string" ? req.body[key].trim() : "";
        else updates[key] = typeof req.body[key] === "string" ? req.body[key].trim() : req.body[key];
      }
    }
    updates.updatedAt = new Date();

    const updated = await Venue.findByIdAndUpdate(venueId, updates, { new: true })
      .populate("category", "name")
      .populate("vendor", "name email");
    res.json({ message: "Venue updated", venue: updated });
  } catch (error) {
    console.error("Vendor update venue error:", error);
    res.status(500).json({ message: "Error updating venue" });
  }
};

const deleteMyVenue = async (req, res) => {
  try {
    const vendorId = req.user?.id;
    const { venueId } = req.params;
    if (!vendorId) return res.status(401).json({ message: "Authentication required" });

    const venue = await Venue.findOne({ _id: venueId, vendor: vendorId });
    if (!venue) return res.status(404).json({ message: "Venue not found or access denied" });

    const Booking = require("../models/Booking");
    const bookingsCount = await Booking.countDocuments({ venue: venueId });
    if (bookingsCount > 0) {
      return res.status(400).json({
        message: `Cannot delete. ${bookingsCount} booking(s) exist for this venue.`,
      });
    }

    await Venue.findByIdAndDelete(venueId);
    res.json({ message: "Venue deleted successfully" });
  } catch (error) {
    console.error("Vendor delete venue error:", error);
    res.status(500).json({ message: "Error deleting venue" });
  }
};

// GET /api/vendor/bookings - list bookings for the vendor's venues
const getMyBookings = async (req, res) => {
  try {
    const vendorId = req.user?.id;
    if (!vendorId) return res.status(401).json({ message: "Authentication required" });

    const myVenueIds = await Venue.find({ vendor: vendorId }).distinct("_id");
    const bookings = await Booking.find({ venue: { $in: myVenueIds } })
      .populate("venue", "name")
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error("Vendor get bookings error:", error);
    res.status(500).json({ message: "Error fetching bookings" });
  }
};

module.exports = {
  submitApplication,
  getMyVenues,
  createMyVenue,
  updateMyVenue,
  deleteMyVenue,
  getMyBookings,
};
