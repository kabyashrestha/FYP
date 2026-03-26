const express = require("express");
const adminMiddleware = require("../middleware/adminMiddleware");
const {
  getDashboardStats,
  getAllUsers, toggleBlockUser, deleteUser,
  getAllVendors, getPendingVendors, updateVendorStatus,
  getVendorApplications, approveVendorApplication, rejectVendorApplication,
  getAllCategories, createCategory, updateCategory, deleteCategory,
  getAllVenues, getVenueDetails, createVenue, updateVenueApproval, toggleVenueStatus, deleteVenue,
  getAllBookings, updateBookingStatus,
  getContactMessages,
  getReports,
} = require("../controllers/adminController");

const router = express.Router();

// All routes require admin authentication
router.use(adminMiddleware);

// Dashboard
router.get("/stats", getDashboardStats);
router.get("/reports", getReports);

// User Management
router.get("/users", getAllUsers);
router.patch("/users/:userId/block", toggleBlockUser);
router.delete("/users/:userId", deleteUser);

// Vendor Management
router.get("/vendors", getAllVendors);
router.get("/vendors/pending", getPendingVendors);
router.patch("/vendors/:vendorId/status", updateVendorStatus);

// Vendor Applications (registration flow)
router.get("/vendor-applications", getVendorApplications);
router.patch("/vendor-applications/:applicationId/approve", approveVendorApplication);
router.patch("/vendor-applications/:applicationId/reject", rejectVendorApplication);

// Category Management
router.get("/categories", getAllCategories);
router.post("/categories", createCategory);
router.put("/categories/:categoryId", updateCategory);
router.delete("/categories/:categoryId", deleteCategory);

// Venue Management
router.get("/venues", getAllVenues);
router.post("/venues", createVenue);
router.get("/venues/:venueId", getVenueDetails);
router.patch("/venues/:venueId/approve", updateVenueApproval);
router.patch("/venues/:venueId/status", toggleVenueStatus);
router.delete("/venues/:venueId", deleteVenue);

// Booking Management
router.get("/bookings", getAllBookings);
router.patch("/bookings/:bookingId/status", updateBookingStatus);

// Contact Us messages
router.get("/contact-messages", getContactMessages);

module.exports = router;
