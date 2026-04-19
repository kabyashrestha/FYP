const User = require("../models/User");
const Venue = require("../models/Venue");
const VenueCategory = require("../models/VenueCategory");
const Booking = require("../models/Booking");
const VendorApplication = require("../models/VendorApplication");
const Vendor = require("../models/Vendor");
const ContactMessage = require("../models/ContactMessage");
const mongoose = require("mongoose");

// ==================== DASHBOARD STATS ====================
const getDashboardStats = async (req, res) => {
  try {
    // Count all non-admin, non-vendor users as "users"; pending = vendor applications awaiting review
    const [totalUsers, totalVendors, totalVenues, totalBookings, pendingVendorApplications, activeVenues] = await Promise.all([
      User.countDocuments({ role: { $nin: ["admin", "vendor"] } }),
      User.countDocuments({ role: "vendor" }),
      Venue.countDocuments(),
      Booking.countDocuments(),
      VendorApplication.countDocuments({ status: "pending" }),
      Venue.countDocuments({ isActive: true, isApproved: true })
    ]);

    // Revenue calculation
    const bookings = await Booking.find({ status: { $in: ["confirmed", "completed"] } });
    const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    // Recent bookings
    const recentBookings = await Booking.find()
      .populate("venue", "name")
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      totalUsers,
      totalVendors,
      totalVenues,
      totalBookings,
      pendingVerifications: pendingVendorApplications,
      activeVenues,
      totalRevenue,
      recentBookings
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({ message: "Error fetching dashboard stats" });
  }
};

// ==================== USER MANAGEMENT ====================
const getAllUsers = async (req, res) => {
  try {
    // Fetch all users except admins and vendors (backwards compatible with old data)
    const users = await User.find({ 
      role: { $nin: ["admin", "vendor"] }
    })
      .select("-password")
      .sort({ createdAt: -1 });
    
    console.log(`Found ${users.length} users in database`);
    res.json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: "Error fetching users" });
  }
};

const toggleBlockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId);
    
    if (!user) return res.status(404).json({ message: "User not found" });
    
    user.isBlocked = !user.isBlocked;
    await user.save();
    
    res.json({ 
      message: `User ${user.isBlocked ? "blocked" : "unblocked"} successfully`,
      user: { id: user._id, isBlocked: user.isBlocked }
    });
  } catch (error) {
    res.status(500).json({ message: "Error updating user" });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findByIdAndDelete(userId);
    
    if (!user) return res.status(404).json({ message: "User not found" });
    
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting user" });
  }
};

// VENDOR MANAGEMENT
const getAllVendors = async (req, res) => {
  try {
    const usersWithVendorRole = await User.find({ role: "vendor" })
      .select("-password")
      .sort({ createdAt: -1 });

    // Sync vendors collection: ensure each user with role "vendor" has a document in vendors (for DB list)
    for (const user of usersWithVendorRole) {
      await Vendor.findOneAndUpdate(
        { userId: user._id },
        {
          userId: user._id,
          fullName: user.name,
          businessName: user.vendorInfo?.businessName || user.name,
          idNumber: user.vendorInfo?.idNumber || "",
          documentImagePath: user.vendorInfo?.documents?.[0]?.url || "",
          status: "approved",
          updatedAt: new Date(),
        },
        { upsert: true, new: true }
      );
    }

    res.json(usersWithVendorRole);
  } catch (error) {
    res.status(500).json({ message: "Error fetching vendors" });
  }
};

const getPendingVendors = async (req, res) => {
  try {
    const vendors = await User.find({ 
      role: "vendor",
      "vendorInfo.verificationStatus": "pending"
    }).select("-password").sort({ createdAt: -1 });
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ message: "Error fetching pending vendors" });
  }
};

const updateVendorStatus = async (req, res) => {
  try {
    const { vendorId } = req.params;
    const { status, note } = req.body;
    
    if (!["approved", "rejected", "suspended"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    
    const vendor = await User.findById(vendorId);
    if (!vendor || vendor.role !== "vendor") {
      return res.status(404).json({ message: "Vendor not found" });
    }
    
    vendor.vendorInfo.verificationStatus = status;
    vendor.vendorInfo.verificationNote = note || "";
    if (status === "approved") vendor.vendorInfo.verifiedAt = new Date();
    
    await vendor.save();
    
    res.json({ 
      message: `Vendor ${status} successfully`,
      vendor: { id: vendor._id, name: vendor.name, verificationStatus: vendor.vendorInfo.verificationStatus }
    });
  } catch (error) {
    res.status(500).json({ message: "Error updating vendor status" });
  }
};

// ==================== VENDOR APPLICATIONS (registration flow) ====================
const getVendorApplications = async (req, res) => {
  try {
    const applications = await VendorApplication.find()
      .populate("userId", "name email phone")
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (error) {
    console.error("Error fetching vendor applications:", error);
    res.status(500).json({ message: "Error fetching vendor applications" });
  }
};

const approveVendorApplication = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const application = await VendorApplication.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }
    if (application.status !== "pending") {
      return res.status(400).json({ message: "Application is not pending" });
    }

    const user = await User.findById(application.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const vendorInfo = {
      businessName: application.hotelOrVenueName,
      idNumber: application.idNumber,
      verificationStatus: "approved",
      verifiedAt: new Date(),
      documents: [...(user.vendorInfo?.documents || []), {
        name: "id_document",
        url: application.documentImagePath,
        uploadedAt: new Date(),
      }],
    };

    const updatedUser = await User.findByIdAndUpdate(
      application.userId,
      {
        $set: {
          role: "vendor",
          vendorInfo,
          updatedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(500).json({ message: "Failed to update user" });
    }

    application.status = "approved";
    application.reviewedAt = new Date();
    application.reviewedBy = req.user?.id;
    application.updatedAt = new Date();
    await application.save();

    // Add/update document in vendors collection (vendor id = user id, stored in User table)
    await Vendor.findOneAndUpdate(
      { userId: application.userId },
      {
        userId: application.userId,
        fullName: application.fullName,
        businessName: application.hotelOrVenueName,
        idNumber: application.idNumber,
        documentImagePath: application.documentImagePath,
        status: "approved",
        updatedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    res.json({
      message: "Application approved. User is now a vendor and can log in to see Vendor Dashboard.",
      application: { _id: application._id, status: application.status },
    });
  } catch (error) {
    console.error("Error approving application:", error);
    res.status(500).json({ message: "Error approving application" });
  }
};

const rejectVendorApplication = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { rejectionNote } = req.body || {};
    const application = await VendorApplication.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }
    if (application.status !== "pending") {
      return res.status(400).json({ message: "Application is not pending" });
    }

    application.status = "rejected";
    application.rejectionNote = rejectionNote || "";
    application.reviewedAt = new Date();
    application.reviewedBy = req.user?.id;
    application.updatedAt = new Date();
    await application.save();

    res.json({
      message: "Application rejected.",
      application: { _id: application._id, status: application.status },
    });
  } catch (error) {
    console.error("Error rejecting application:", error);
    res.status(500).json({ message: "Error rejecting application" });
  }
};

// ==================== CATEGORY MANAGEMENT ====================
const getAllCategories = async (req, res) => {
  try {
    const categories = await VenueCategory.find().sort({ name: 1 });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: "Error fetching categories" });
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, description, icon } = req.body;
    
    if (!name) return res.status(400).json({ message: "Category name is required" });
    
    const exists = await VenueCategory.findOne({ name });
    if (exists) return res.status(400).json({ message: "Category already exists" });
    
    const category = await VenueCategory.create({ name, description, icon });
    res.status(201).json({ message: "Category created", category });
  } catch (error) {
    res.status(500).json({ message: "Error creating category" });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { name, description, icon, isActive } = req.body;
    
    const category = await VenueCategory.findByIdAndUpdate(
      categoryId,
      { name, description, icon, isActive },
      { new: true }
    );
    
    if (!category) return res.status(404).json({ message: "Category not found" });
    
    res.json({ message: "Category updated", category });
  } catch (error) {
    res.status(500).json({ message: "Error updating category" });
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    
    const venuesCount = await Venue.countDocuments({ category: categoryId });
    if (venuesCount > 0) {
      return res.status(400).json({ message: `Cannot delete. ${venuesCount} venues use this category` });
    }
    
    const category = await VenueCategory.findByIdAndDelete(categoryId);
    if (!category) return res.status(404).json({ message: "Category not found" });
    
    res.json({ message: "Category deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting category" });
  }
};

// ==================== VENUE MANAGEMENT ====================
const getAllVenues = async (req, res) => {
  try {
    const venues = await Venue.find()
      .populate("category", "name")
      .populate("vendor", "name email")
      .sort({ createdAt: -1 });
    res.json(venues);
  } catch (error) {
    res.status(500).json({ message: "Error fetching venues" });
  }
};

// Admin: create venue directly (approved by default)
const createVenue = async (req, res) => {
  try {
    const {
      name,
      description,
      address,
      city,
      category,
      vendor,
      capacity,
      pricePerDay,
      images,
      panoramaImage,
      amenities,
      contactPhone,
      contactEmail,
      mapLink,
      menu: menuRaw,
      isApproved,
      isActive,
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
    const menu = normalizeMenu(menuRaw);

    const vendorId =
      vendor ||
      (mongoose.isValidObjectId(req.user?.id) ? req.user.id : null);

    // If category not provided, auto-create/use a default one
    let categoryId = category;
    if (!categoryId) {
      let defaultCat = await VenueCategory.findOne({ name: "Uncategorized" });
      if (!defaultCat) {
        defaultCat = await VenueCategory.create({
          name: "Uncategorized",
          description: "Default category (auto-created)",
          icon: "🏷️",
          isActive: true,
        });
      }
      categoryId = String(defaultCat._id);
    }

    if (!name || !address || !city || !vendorId || !capacity || !pricePerDay) {
      return res.status(400).json({
        message:
          "Missing required fields: name, address, city, vendor, capacity, pricePerDay. Please select a vendor in the form.",
      });
    }

    // Verify references exist (optional but safer)
    const [catDoc, vendorDoc] = await Promise.all([
      VenueCategory.findById(categoryId),
      User.findById(vendorId),
    ]);

    if (!catDoc) return res.status(400).json({ message: "Invalid category" });
    if (!vendorDoc) return res.status(400).json({ message: "Invalid vendor" });

    const venue = await Venue.create({
      name,
      description: description || "",
      address,
      city,
      category: categoryId,
      vendor: vendorId,
      capacity: Number(capacity),
      pricePerDay: Number(pricePerDay),
      images: Array.isArray(images) ? images : [],
      panoramaImage:
        panoramaImage != null && typeof panoramaImage === "string" ? panoramaImage.trim() : "",
      amenities: Array.isArray(amenities) ? amenities : [],
      contactPhone: contactPhone || "",
      contactEmail: contactEmail || "",
      mapLink: mapLink?.trim() || "",
      menu,
      isApproved: true,
      isActive: true,
    });

    const created = await Venue.findById(venue._id)
      .populate("category", "name")
      .populate("vendor", "name email");

    res.status(201).json({ message: "Venue created", venue: created });
  } catch (error) {
    console.error("Create venue error:", error);
    res.status(500).json({ message: "Error creating venue" });
  }
};

const getVenueDetails = async (req, res) => {
  try {
    const { venueId } = req.params;
    const venue = await Venue.findById(venueId)
      .populate("category", "name")
      .populate("vendor", "name email phone");
    
    if (!venue) return res.status(404).json({ message: "Venue not found" });
    
    res.json(venue);
  } catch (error) {
    res.status(500).json({ message: "Error fetching venue" });
  }
};

const updateVenueApproval = async (req, res) => {
  try {
    const { venueId } = req.params;
    const { isApproved } = req.body;
    
    // When approving, also set isActive true so venue shows on public Venues page
    const update = {
      isApproved: Boolean(isApproved),
      updatedAt: new Date(),
    };
    if (isApproved) {
      update.isActive = true;
    }
    
    const venue = await Venue.findByIdAndUpdate(
      venueId,
      update,
      { new: true }
    );
    
    if (!venue) return res.status(404).json({ message: "Venue not found" });
    
    res.json({ message: `Venue ${isApproved ? "approved" : "rejected"}`, venue });
  } catch (error) {
    res.status(500).json({ message: "Error updating venue" });
  }
};

const toggleVenueStatus = async (req, res) => {
  try {
    const { venueId } = req.params;
    const venue = await Venue.findById(venueId);
    
    if (!venue) return res.status(404).json({ message: "Venue not found" });
    
    venue.isActive = !venue.isActive;
    venue.updatedAt = new Date();
    await venue.save();
    
    res.json({ message: `Venue ${venue.isActive ? "activated" : "deactivated"}`, venue });
  } catch (error) {
    res.status(500).json({ message: "Error updating venue" });
  }
};

const deleteVenue = async (req, res) => {
  try {
    const { venueId } = req.params;
    
    // Check for existing bookings
    const bookingsCount = await Booking.countDocuments({ venue: venueId });
    if (bookingsCount > 0) {
      return res.status(400).json({ message: `Cannot delete. ${bookingsCount} bookings exist for this venue` });
    }
    
    const venue = await Venue.findByIdAndDelete(venueId);
    if (!venue) return res.status(404).json({ message: "Venue not found" });
    
    res.json({ message: "Venue deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting venue" });
  }
};

// ==================== BOOKING MANAGEMENT ====================
const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("venue", "name")
      .populate("user", "name email")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: "Error fetching bookings" });
  }
};

const updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status } = req.body;
    
    if (!["pending", "confirmed", "cancelled", "completed"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    
    const booking = await Booking.findByIdAndUpdate(
      bookingId,
      { status },
      { new: true }
    ).populate("venue", "name").populate("user", "name email");
    
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    
    res.json({ message: `Booking ${status}`, booking });
  } catch (error) {
    res.status(500).json({ message: "Error updating booking" });
  }
};

// ==================== CONTACT MESSAGES ====================
const getContactMessages = async (req, res) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.json(messages);
  } catch (error) {
    console.error("Error fetching contact messages:", error);
    res.status(500).json({ message: "Error fetching contact messages" });
  }
};

// ==================== REPORTS ====================
const getReports = async (req, res) => {
  try {
    // Monthly bookings
    const monthlyBookings = await Booking.aggregate([
      {
        $group: {
          _id: { $month: "$createdAt" },
          count: { $sum: 1 },
          revenue: { $sum: "$totalAmount" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Bookings by status
    const bookingsByStatus = await Booking.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);

    // Top venues
    const topVenues = await Booking.aggregate([
      { $group: { _id: "$venue", bookings: { $sum: 1 }, revenue: { $sum: "$totalAmount" } } },
      { $sort: { bookings: -1 } },
      { $limit: 5 },
      { $lookup: { from: "venues", localField: "_id", foreignField: "_id", as: "venue" } },
      { $unwind: "$venue" },
      { $project: { name: "$venue.name", bookings: 1, revenue: 1 } }
    ]);

    // Users by role
    const usersByRole = await User.aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } }
    ]);

    res.json({ monthlyBookings, bookingsByStatus, topVenues, usersByRole });
  } catch (error) {
    console.error("Reports error:", error);
    res.status(500).json({ message: "Error generating reports" });
  }
};

module.exports = {
  getDashboardStats,
  getAllUsers, toggleBlockUser, deleteUser,
  getAllVendors, getPendingVendors, updateVendorStatus,
  getVendorApplications, approveVendorApplication, rejectVendorApplication,
  getAllCategories, createCategory, updateCategory, deleteCategory,
  getAllVenues, createVenue, getVenueDetails, updateVenueApproval, toggleVenueStatus, deleteVenue,
  getAllBookings, updateBookingStatus,
  getContactMessages,
  getReports,
};
