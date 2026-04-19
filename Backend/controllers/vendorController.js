const VendorApplication = require("../models/VendorApplication");
const User = require("../models/User");
const Venue = require("../models/Venue");
const VenueCategory = require("../models/VenueCategory");
const Booking = require("../models/Booking");
const mongoose = require("mongoose");
const {
  getRelativeDocPath,
  normalizeRoomPricing,
  getLowestRoomPrice,
} = require("../utils/vendorVenueUtils");

const normalizePartyTypes = (val) => {
  if (val == null) return [];
  let arr = val;
  if (typeof val === "string") {
    const t = val.trim();
    if (t.startsWith("[")) {
      try {
        const parsed = JSON.parse(t);
        arr = Array.isArray(parsed) ? parsed : [];
      } catch {
        arr = t.split(",").map((s) => s.trim());
      }
    } else {
      arr = t.split(",").map((s) => s.trim());
    }
  }
  if (!Array.isArray(arr)) return [];
  const cleaned = arr
    .map((s) => String(s).trim())
    .filter((s) => s.length > 0 && s.length <= 80);
  return [...new Set(cleaned)].slice(0, 30);
};

const API_BASE = process.env.API_BASE_URL || "http://127.0.0.1:3001";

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
    res.set("Cache-Control", "no-store, no-cache, must-revalidate");
    res.json(venues);
  } catch (error) {
    console.error("Error fetching vendor venues:", error);
    res.status(500).json({ message: "Error fetching venues" });
  }
};

// GET /api/vendor/venues/:venueId - get single venue (vendor must own it)
const getMyVenueById = async (req, res) => {
  try {
    const vendorId = req.user?.id;
    if (!vendorId) return res.status(401).json({ message: "Authentication required" });
    const { venueId } = req.params;

    const venue = await Venue.findOne({ _id: venueId, vendor: vendorId })
      .populate("category", "name icon")
      .populate("vendor", "name email");
    if (!venue) return res.status(404).json({ message: "Venue not found or access denied" });
    res.json(venue);
  } catch (error) {
    console.error("Error fetching vendor venue:", error);
    res.status(500).json({ message: "Error fetching venue" });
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
      roomPricing: roomPricingRaw,
      images: imagesRaw,
      panoramaImage,
      amenities,
      contactPhone,
      contactEmail,
      mapLink,
      menu: menuRaw,
      partyTypes: partyTypesRaw,
    } = req.body;

    const normalizeMenu = (val) => {
      if (!Array.isArray(val)) return [];
      return val
        .filter((m) => m && typeof m === "object")
        .map((m) => ({
          menuName: (m.menuName && String(m.menuName).trim()) || "",
          menuPrice: Math.max(0, Number(m.menuPrice) || 0),
        }))
        .filter((m) => m.menuName.length > 0);
    };

    const normalizeUrlArray = (val) => {
      if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
      if (typeof val === "string") return val.split(",").map((s) => s.trim()).filter(Boolean);
      return [];
    };
    const images = normalizeUrlArray(imagesRaw);
    const panorama =
      panoramaImage != null && typeof panoramaImage === "string" ? panoramaImage.trim() : "";

    const roomPricing = normalizeRoomPricing(roomPricingRaw);
    const lowestRoomPrice = getLowestRoomPrice(roomPricing);
    const basePrice = Math.max(0, Number(pricePerDay) || 0);

    if (!name?.trim() || !address?.trim() || !city?.trim() || !capacity || (!basePrice && !lowestRoomPrice)) {
      return res.status(400).json({
        message: "Missing required fields: name, address, city, capacity, and pricing (base price or room prices)",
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

    const menu = normalizeMenu(menuRaw);
    const partyTypes = normalizePartyTypes(partyTypesRaw);
    const venue = await Venue.create({
      name: name.trim(),
      description: description || "",
      address: address.trim(),
      city: city.trim(),
      category: categoryId,
      vendor: vendorId,
      capacity: Number(capacity),
      pricePerDay: basePrice || lowestRoomPrice,
      roomPricing,
      images,
      panoramaImage: panorama,
      amenities: Array.isArray(amenities) ? amenities : (typeof amenities === "string" ? amenities.split(",").map((s) => s.trim()).filter(Boolean) : []),
      contactPhone: contactPhone || "",
      contactEmail: contactEmail || "",
      mapLink: mapLink?.trim() || "",
      menu,
      partyTypes,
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

    const normalizeMenu = (val) => {
      let arr = val;
      if (typeof val === "string") {
        try {
          arr = JSON.parse(val);
        } catch (e) {
          return [];
        }
      }
      if (!Array.isArray(arr)) return [];
      return arr
        .filter((m) => m && typeof m === "object")
        .map((m) => ({
          menuName: (m.menuName != null && String(m.menuName).trim()) ? String(m.menuName).trim() : "",
          menuPrice: Math.max(0, Number(m.menuPrice) || 0),
        }))
        .filter((m) => m.menuName.length > 0);
    };
    const allowed = [
      "name",
      "description",
      "address",
      "city",
      "capacity",
      "pricePerDay",
      "roomPricing",
      "images",
      "panoramaImage",
      "amenities",
      "contactPhone",
      "contactEmail",
      "mapLink",
      "menu",
      "partyTypes",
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
        else if (key === "roomPricing") updates[key] = normalizeRoomPricing(req.body[key]);
        else if (key === "images" || key === "amenities") updates[key] = normalizeUrlArray(req.body[key]);
        else if (key === "mapLink" || key === "panoramaImage") {
          updates[key] = typeof req.body[key] === "string" ? req.body[key].trim() : "";
        }
        else if (key === "menu") updates[key] = normalizeMenu(req.body[key]);
        else if (key === "partyTypes") updates[key] = normalizePartyTypes(req.body[key]);
        else updates[key] = typeof req.body[key] === "string" ? req.body[key].trim() : req.body[key];
      }
    }
    if (Object.prototype.hasOwnProperty.call(updates, "roomPricing") && !Object.prototype.hasOwnProperty.call(updates, "pricePerDay")) {
      const lowestRoomPrice = getLowestRoomPrice(updates.roomPricing);
      if (lowestRoomPrice > 0) updates.pricePerDay = lowestRoomPrice;
    }
    updates.updatedAt = new Date();

    // Always apply menu when sent in body so it is persisted to DB
    if (Object.prototype.hasOwnProperty.call(req.body, "menu")) {
      updates.menu = normalizeMenu(req.body.menu);
    }
    // Same for party types (vendor toggles must persist even if other fields unchanged)
    if (Object.prototype.hasOwnProperty.call(req.body, "partyTypes")) {
      updates.partyTypes = normalizePartyTypes(req.body.partyTypes);
    }

    // Category must be applied on PATCH (not only in the generic allowed loop) so vendor can switch e.g. to Banquet
    if (req.body.category != null && String(req.body.category).trim() !== "") {
      const categoryId = String(req.body.category).trim();
      if (!mongoose.isValidObjectId(categoryId)) {
        return res.status(400).json({ message: "Invalid category id" });
      }
      const catDoc = await VenueCategory.findById(categoryId);
      if (!catDoc) {
        return res.status(400).json({ message: "Invalid category" });
      }
      updates.category = categoryId;
    }

    const updated = await Venue.findOneAndUpdate(
      { _id: venueId, vendor: vendorId },
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate("category", "name")
      .populate("vendor", "name email");
    if (!updated) {
      return res.status(404).json({ message: "Venue not found or access denied" });
    }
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
  getMyVenueById,
  createMyVenue,
  updateMyVenue,
  deleteMyVenue,
  getMyBookings,
};
