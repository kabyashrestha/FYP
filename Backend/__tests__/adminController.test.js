jest.mock("../models/User");
jest.mock("../models/VendorApplication");
jest.mock("../models/Vendor");
jest.mock("../models/Booking");
jest.mock("../models/ContactMessage");
jest.mock("../models/Venue");
jest.mock("../models/VenueCategory");

const User = require("../models/User");
const VendorApplication = require("../models/VendorApplication");
const Vendor = require("../models/Vendor");
const Booking = require("../models/Booking");
const ContactMessage = require("../models/ContactMessage");
const Venue = require("../models/Venue");
const VenueCategory = require("../models/VenueCategory");
const {
  updateBookingStatus,
  toggleBlockUser,
  approveVendorApplication,
  rejectVendorApplication,
  getContactMessages,
  createVenue,
} = require("../controllers/adminController");

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res)
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

function mockBookingUpdateChain(result) {
  const q3 = { then: (fn) => Promise.resolve(result).then(fn) };
  const q2 = { populate: jest.fn(() => q3) };
  const q1 = { populate: jest.fn(() => q2) };
  return q1;
}

function validAdminCreateVenueBody(overrides = {}) {
  return {
    name: "Grand Hall",
    address: "1 Main St",
    city: "Kathmandu",
    category: "507f1f77bcf86cd799439011",
    vendor: "507f1f77bcf86cd799439012",
    capacity: 200,
    pricePerDay: 1500,
    ...overrides,
  };
}

describe("adminController (selected handlers)", () => {
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    jest.clearAllMocks();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe("updateBookingStatus", () => {
    it("returns 400 for invalid status", async () => {
      const req = { params: { bookingId: "b1" }, body: { status: "bogus" } };
      const res = mockRes();
      await updateBookingStatus(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(Booking.findByIdAndUpdate).not.toHaveBeenCalled();
    });

    it("returns 404 when booking missing", async () => {
      Booking.findByIdAndUpdate.mockReturnValue(mockBookingUpdateChain(null));
      const req = { params: { bookingId: "b1" }, body: { status: "confirmed" } };
      const res = mockRes();
      await updateBookingStatus(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns updated booking on success", async () => {
      const booking = { _id: "b1", status: "completed" };
      Booking.findByIdAndUpdate.mockReturnValue(mockBookingUpdateChain(booking));
      const req = { params: { bookingId: "b1" }, body: { status: "completed" } };
      const res = mockRes();
      await updateBookingStatus(req, res);
      expect(Booking.findByIdAndUpdate).toHaveBeenCalledWith(
        "b1",
        { status: "completed" },
        { new: true }
      );
      expect(res.json).toHaveBeenCalledWith({
        message: "Booking completed",
        booking,
      });
    });

    it("rejects reopening a cancelled booking back to confirmed", async () => {
      const cancelledBooking = { _id: "b1", status: "cancelled" };
      Booking.findById.mockResolvedValue(cancelledBooking);
      const req = { params: { bookingId: "b1" }, body: { status: "confirmed" } };
      const res = mockRes();

      await updateBookingStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(Booking.findByIdAndUpdate).not.toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        message: "Cancelled bookings cannot be reopened",
      });
    });
  });

  describe("toggleBlockUser", () => {
    it("returns 404 when user missing", async () => {
      User.findById.mockResolvedValue(null);
      const req = { params: { userId: "u1" } };
      const res = mockRes();
      await toggleBlockUser(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("toggles isBlocked and saves", async () => {
      const user = {
        _id: "u1",
        isBlocked: false,
        save: jest.fn().mockResolvedValue(),
      };
      User.findById.mockResolvedValue(user);
      const req = { params: { userId: "u1" } };
      const res = mockRes();
      await toggleBlockUser(req, res);
      expect(user.isBlocked).toBe(true);
      expect(user.save).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        message: "User blocked successfully",
        user: { id: "u1", isBlocked: true },
      });
    });
  });

  describe("approveVendorApplication", () => {
    const applicationId = "507f1f77bcf86cd799439011";

    it("returns 404 when application missing", async () => {
      VendorApplication.findById.mockResolvedValue(null);
      const req = { params: { applicationId }, user: { id: "admin1" } };
      const res = mockRes();
      await approveVendorApplication(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns 400 when application not pending", async () => {
      VendorApplication.findById.mockResolvedValue({
        _id: applicationId,
        status: "approved",
      });
      const req = { params: { applicationId }, user: { id: "admin1" } };
      const res = mockRes();
      await approveVendorApplication(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("updates user, saves application, upserts vendor", async () => {
      const appDoc = {
        _id: applicationId,
        status: "pending",
        userId: "user-v1",
        fullName: "Vendor Name",
        hotelOrVenueName: "Hotel H",
        idNumber: "ID-1",
        documentImagePath: "doc/path.jpg",
        save: jest.fn().mockResolvedValue(),
      };
      VendorApplication.findById.mockResolvedValue(appDoc);
      User.findById.mockResolvedValue({ _id: "user-v1", vendorInfo: {} });
      User.findByIdAndUpdate.mockResolvedValue({ _id: "user-v1" });
      Vendor.findOneAndUpdate.mockResolvedValue({});

      const req = { params: { applicationId }, user: { id: "admin1" } };
      const res = mockRes();
      await approveVendorApplication(req, res);

      expect(User.findByIdAndUpdate).toHaveBeenCalled();
      expect(appDoc.save).toHaveBeenCalled();
      expect(Vendor.findOneAndUpdate).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining("approved"),
          application: { _id: applicationId, status: "approved" },
        })
      );
    });

    it("rejects approval when the application has no verification document", async () => {
      const appDoc = {
        _id: applicationId,
        status: "pending",
        userId: "user-v1",
        fullName: "Vendor Name",
        hotelOrVenueName: "Hotel H",
        idNumber: "ID-1",
        documentImagePath: "",
        save: jest.fn().mockResolvedValue(),
      };
      VendorApplication.findById.mockResolvedValue(appDoc);
      User.findById.mockResolvedValue({ _id: "user-v1", vendorInfo: {} });

      const req = { params: { applicationId }, user: { id: "admin1" } };
      const res = mockRes();
      await approveVendorApplication(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(User.findByIdAndUpdate).not.toHaveBeenCalled();
      expect(Vendor.findOneAndUpdate).not.toHaveBeenCalled();
      expect(appDoc.save).not.toHaveBeenCalled();
    });
  });

  describe("rejectVendorApplication", () => {
    it("returns 400 when not pending", async () => {
      VendorApplication.findById.mockResolvedValue({ status: "approved" });
      const req = { params: { applicationId: "a1" }, body: {} };
      const res = mockRes();
      await rejectVendorApplication(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("marks application rejected", async () => {
      const appDoc = {
        _id: "a1",
        status: "pending",
        save: jest.fn().mockResolvedValue(),
      };
      VendorApplication.findById.mockResolvedValue(appDoc);
      const req = { params: { applicationId: "a1" }, body: { rejectionNote: "No docs" } };
      const res = mockRes();
      await rejectVendorApplication(req, res);
      expect(appDoc.status).toBe("rejected");
      expect(appDoc.rejectionNote).toBe("No docs");
      expect(appDoc.save).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        message: "Application rejected.",
        application: { _id: "a1", status: "rejected" },
      });
    });
  });

  describe("getContactMessages", () => {
    it("returns sorted messages", async () => {
      const list = [{ _id: "c1" }];
      const sortMock = jest.fn().mockResolvedValue(list);
      ContactMessage.find.mockReturnValue({ sort: sortMock });

      const req = {};
      const res = mockRes();
      await getContactMessages(req, res);
      expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
      expect(res.json).toHaveBeenCalledWith(list);
    });
  });

  describe("createVenue (360° / panoramaImage)", () => {
    beforeEach(() => {
      VenueCategory.findById.mockResolvedValue({ _id: "507f1f77bcf86cd799439011" });
      User.findById.mockResolvedValue({ _id: "507f1f77bcf86cd799439012", role: "vendor" });
      Venue.create.mockResolvedValue({ _id: "newVenueId" });
      Venue.findById.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockResolvedValue({ _id: "newVenueId", name: "Grand Hall" }),
        }),
      });
    });

    it("passes trimmed panoramaImage string to Venue.create", async () => {
      const url = "  https://cdn.example.com/venues/pano.jpg  ";
      const req = {
        body: validAdminCreateVenueBody({ panoramaImage: url }),
        user: { id: "admin1" },
      };
      const res = mockRes();
      await createVenue(req, res);

      expect(Venue.create).toHaveBeenCalledWith(
        expect.objectContaining({
          panoramaImage: "https://cdn.example.com/venues/pano.jpg",
        })
      );
      expect(res.status).toHaveBeenCalledWith(201);
    });

    it("stores empty panoramaImage when value is null or non-string", async () => {
      for (const panoramaImage of [null, undefined, 99, {}]) {
        jest.clearAllMocks();
        VenueCategory.findById.mockResolvedValue({ _id: "507f1f77bcf86cd799439011" });
        User.findById.mockResolvedValue({ _id: "507f1f77bcf86cd799439012", role: "vendor" });
        Venue.create.mockResolvedValue({ _id: "newVenueId" });
        Venue.findById.mockReturnValue({
          populate: jest.fn().mockReturnValue({
            populate: jest.fn().mockResolvedValue({ _id: "newVenueId" }),
          }),
        });

        const req = {
          body: validAdminCreateVenueBody({ panoramaImage }),
          user: { id: "admin1" },
        };
        const res = mockRes();
        await createVenue(req, res);

        expect(Venue.create).toHaveBeenCalledWith(
          expect.objectContaining({ panoramaImage: "" })
        );
      }
    });
  });
});
