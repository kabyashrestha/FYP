const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const vendorMiddleware = require("../middleware/vendorMiddleware");
const { uploadVendorDocument } = require("../config/multer");
const {
  submitApplication,
  getMyVenues,
  getMyVenueById,
  createMyVenue,
  updateMyVenue,
  deleteMyVenue,
  getMyBookings,
} = require("../controllers/vendorController");

const router = express.Router();

// GET /api/vendor - health check (verify vendor API is mounted)
router.get("/", (req, res) => {
  res.json({ ok: true, message: "Vendor API" });
});

// POST /api/vendor/apply - JWT required, file upload (any logged-in user)
router.post(
  "/apply",
  authMiddleware,
  uploadVendorDocument.single("document"),
  submitApplication
);

// Vendor-only routes (require role vendor)
router.get("/venues", vendorMiddleware, getMyVenues);
router.get("/venues/:venueId", vendorMiddleware, getMyVenueById);
router.get("/bookings", vendorMiddleware, getMyBookings);
router.post("/venues", vendorMiddleware, createMyVenue);
router.patch("/venues/:venueId", vendorMiddleware, updateMyVenue);
router.delete("/venues/:venueId", vendorMiddleware, deleteMyVenue);

module.exports = router;
