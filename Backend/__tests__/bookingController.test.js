jest.mock("../models/Venue");
jest.mock("../models/Booking");
jest.mock("../utils/sendEmail", () => ({
  sendEmail: jest.fn().mockResolvedValue(undefined),
}));

const Venue = require("../models/Venue");
const Booking = require("../models/Booking");
const { sendEmail } = require("../utils/sendEmail");
const { createBooking, getMyBookings, deleteMyBooking } = require("../controllers/bookingController");

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

function aggregateThenable(result) {
  const q = {};
  q.populate = jest.fn(() => q);
  q.then = (onFulfilled, onRejected) => Promise.resolve(result).then(onFulfilled, onRejected);
  return q;
}

describe("bookingController", () => {
  let consoleErrorSpy;
  let consoleLogSpy;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    jest.clearAllMocks();
    delete process.env.ADMIN_EMAIL;
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleLogSpy.mockRestore();
  });

  describe("createBooking", () => {
    const venueId = "507f1f77bcf86cd799439011";
    const baseBody = {
      venueId,
      contactName: "  Ada  ",
      contactPhone: " 9800000000 ",
      contactEmail: "ada@test.com",
      eventDate: "2026-05-01",
      totalAmount: 5000,
      guestCount: 2,
    };

    it("returns 400 when required fields missing", async () => {
      Venue.findById.mockResolvedValue({ _id: venueId, capacity: 10, name: "V", partyTypes: [] });
      const req = { body: { venueId, contactName: "x", contactPhone: "1", eventDate: "2026-05-01" }, user: null };
      const res = mockRes();
      await createBooking(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(Booking.aggregate).not.toHaveBeenCalled();
    });

    it("returns 404 when venue not found", async () => {
      Venue.findById.mockResolvedValue(null);
      const req = { body: baseBody, user: null };
      const res = mockRes();
      await createBooking(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
      expect(Booking.aggregate).not.toHaveBeenCalled();
    });

    it("returns 400 when venue requires party type but invalid", async () => {
      Venue.findById.mockResolvedValue({
        _id: venueId,
        capacity: 50,
        name: "Banquet",
        partyTypes: ["Wedding", "Corporate"],
      });
      const req = {
        body: { ...baseBody, partyType: "Birthday" },
        user: null,
      };
      const res = mockRes();
      await createBooking(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: "Please select a valid party type for this venue.",
      });
    });

    it("returns 400 when event date invalid", async () => {
      Venue.findById.mockResolvedValue({ _id: venueId, capacity: 10, name: "V", partyTypes: [] });
      const req = { body: { ...baseBody, eventDate: "" }, user: null };
      const res = mockRes();
      await createBooking(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 400 when not enough capacity", async () => {
      Venue.findById.mockResolvedValue({ _id: venueId, capacity: 5, name: "V", partyTypes: [] });
      Booking.aggregate.mockResolvedValue([{ _id: null, totalBooked: 4 }]);
      const req = { body: { ...baseBody, guestCount: 5 }, user: null };
      const res = mockRes();
      await createBooking(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: expect.stringContaining("Not enough capacity"),
      });
    });

    it("returns 201 and creates booking when capacity ok", async () => {
      Venue.findById.mockResolvedValue({ _id: venueId, capacity: 100, name: "Grand", partyTypes: [] });
      Booking.aggregate.mockResolvedValue([{ _id: null, totalBooked: 10 }]);
      const created = { _id: "booking-new-1" };
      Booking.create.mockResolvedValue(created);
      const populated = { _id: created._id, venue: { name: "Grand" }, user: null };
      Booking.findById.mockImplementation(() => aggregateThenable(populated));

      const req = { body: baseBody, user: { id: "user-oid-1" } };
      const res = mockRes();
      await createBooking(req, res);

      expect(Booking.create).toHaveBeenCalled();
      const createArg = Booking.create.mock.calls[0][0];
      expect(createArg.venue).toBe(venueId);
      expect(createArg.guestCount).toBe(2);
      expect(createArg.status).toBe("pending");
      expect(sendEmail).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: "Booking submitted successfully.",
        booking: populated,
      });
    });

    it("sets status confirmed when specialRequests indicates Khalti paid", async () => {
      Venue.findById.mockResolvedValue({ _id: venueId, capacity: 50, name: "V", partyTypes: [] });
      Booking.aggregate.mockResolvedValue([]);
      Booking.create.mockResolvedValue({ _id: "b2" });
      Booking.findById.mockImplementation(() => aggregateThenable({ _id: "b2" }));

      const req = {
        body: {
          ...baseBody,
          specialRequests: "Payment: Khalti Completed",
        },
        user: null,
      };
      const res = mockRes();
      await createBooking(req, res);
      expect(Booking.create.mock.calls[0][0].status).toBe("confirmed");
    });
  });

  describe("getMyBookings", () => {
    it("returns 401 without user id or email", async () => {
      const req = { user: {} };
      const res = mockRes();
      await getMyBookings(req, res);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns bookings for valid ObjectId user", async () => {
      const list = [{ _id: "b1" }];
      const chain = {};
      chain.populate = jest.fn(() => chain);
      chain.sort = jest.fn(() => chain);
      chain.lean = jest.fn().mockResolvedValue(list);
      Booking.find.mockReturnValue(chain);

      const req = { user: { id: "507f1f77bcf86cd799439011", email: "u@test.com" } };
      const res = mockRes();
      await getMyBookings(req, res);
      expect(res.json).toHaveBeenCalledWith(list);
    });

    it("queries by email when user id invalid but email present", async () => {
      const chain = {};
      chain.populate = jest.fn(() => chain);
      chain.sort = jest.fn(() => chain);
      chain.lean = jest.fn().mockResolvedValue([]);
      Booking.find.mockReturnValue(chain);

      const req = { user: { id: "not-an-objectid", email: "Guest@Test.COM" } };
      const res = mockRes();
      await getMyBookings(req, res);
      expect(Booking.find).toHaveBeenCalled();
      const arg = Booking.find.mock.calls[0][0];
      expect(arg.contactEmail).toBeInstanceOf(RegExp);
      expect(res.json).toHaveBeenCalledWith([]);
    });
  });

  describe("deleteMyBooking", () => {
    it("returns 401 without credentials", async () => {
      const req = { params: { bookingId: "x" }, user: {} };
      const res = mockRes();
      await deleteMyBooking(req, res);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns 404 when booking not owned", async () => {
      Booking.findOne.mockResolvedValue(null);
      const req = {
        params: { bookingId: "507f1f77bcf86cd799439099" },
        user: { id: "507f1f77bcf86cd799439011", email: "a@b.com" },
      };
      const res = mockRes();
      await deleteMyBooking(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("deletes booking when found", async () => {
      const bookingId = "507f1f77bcf86cd799439099";
      Booking.findOne.mockResolvedValue({ _id: bookingId });
      Booking.findByIdAndDelete.mockResolvedValue({});
      const req = {
        params: { bookingId },
        user: { id: "507f1f77bcf86cd799439011" },
      };
      const res = mockRes();
      await deleteMyBooking(req, res);
      expect(Booking.findByIdAndDelete).toHaveBeenCalledWith(bookingId);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: "Reservation cancelled successfully.",
      });
    });
  });
});
