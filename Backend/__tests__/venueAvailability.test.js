jest.mock("../models/Venue");
jest.mock("../models/Booking");

const Venue = require("../models/Venue");
const Booking = require("../models/Booking");
const { getVenueAvailability } = require("../controllers/venueController");

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

function mockVenueFindByIdLean(venueDoc) {
  const lean = jest.fn().mockResolvedValue(venueDoc);
  const select = jest.fn().mockReturnValue({ lean });
  Venue.findById.mockReturnValue({ select });
  return { select, lean };
}

describe("getVenueAvailability (real-time capacity)", () => {
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    jest.clearAllMocks();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("returns 400 when date query is missing", async () => {
    const req = { params: { venueId: "507f1f77bcf86cd799439011" }, query: {} };
    const res = mockRes();
    await getVenueAvailability(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Query parameter 'date' (YYYY-MM-DD) is required",
    });
    expect(Venue.findById).not.toHaveBeenCalled();
    expect(Booking.aggregate).not.toHaveBeenCalled();
  });

  it("returns 404 when venue does not exist", async () => {
    mockVenueFindByIdLean(null);
    const req = {
      params: { venueId: "507f1f77bcf86cd799439011" },
      query: { date: "2026-04-09" },
    };
    const res = mockRes();
    await getVenueAvailability(req, res);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: "Venue not found" });
    expect(Booking.aggregate).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid date string", async () => {
    const venueId = "507f1f77bcf86cd799439011";
    mockVenueFindByIdLean({ _id: venueId, capacity: 50, name: "Test" });
    const req = { params: { venueId }, query: { date: "not-a-date" } };
    const res = mockRes();
    await getVenueAvailability(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Invalid date format. Use YYYY-MM-DD.",
    });
    expect(Booking.aggregate).not.toHaveBeenCalled();
  });

  it("normalizes date from ISO string and aggregates bookings for that UTC day", async () => {
    const venueId = "507f1f77bcf86cd799439011";
    mockVenueFindByIdLean({ _id: venueId, capacity: 100, name: "Grand Hall" });
    Booking.aggregate.mockResolvedValue([{ _id: null, totalBooked: 40 }]);

    const req = {
      params: { venueId },
      query: { date: "2026-06-15T14:30:00.000Z" },
    };
    const res = mockRes();
    await getVenueAvailability(req, res);

    expect(Booking.aggregate).toHaveBeenCalledTimes(1);
    const pipeline = Booking.aggregate.mock.calls[0][0];
    expect(pipeline).toHaveLength(2);
    const matchStage = pipeline[0].$match;
    expect(matchStage.venue).toBe(venueId);
    expect(matchStage.status.$in).toEqual(["pending", "confirmed", "completed"]);
    expect(matchStage.eventDate.$gte).toEqual(new Date("2026-06-15T00:00:00.000Z"));
    expect(matchStage.eventDate.$lt).toEqual(new Date("2026-06-16T00:00:00.000Z"));

    expect(res.json).toHaveBeenCalledWith({
      venueId,
      date: "2026-06-15",
      capacity: 100,
      totalBooked: 40,
      remaining: 60,
      available: true,
    });
  });

  it("treats empty aggregate result as zero booked", async () => {
    const venueId = "507f1f77bcf86cd799439011";
    mockVenueFindByIdLean({ _id: venueId, capacity: 25, name: "Small" });
    Booking.aggregate.mockResolvedValue([]);

    const req = { params: { venueId }, query: { date: "2026-01-01" } };
    const res = mockRes();
    await getVenueAvailability(req, res);

    expect(res.json).toHaveBeenCalledWith({
      venueId,
      date: "2026-01-01",
      capacity: 25,
      totalBooked: 0,
      remaining: 25,
      available: true,
    });
  });

  it("coerces missing or invalid capacity to 0", async () => {
    const venueId = "507f1f77bcf86cd799439011";
    mockVenueFindByIdLean({ _id: venueId, capacity: null, name: "No cap" });
    Booking.aggregate.mockResolvedValue([]);

    const req = { params: { venueId }, query: { date: "2026-03-01" } };
    const res = mockRes();
    await getVenueAvailability(req, res);

    expect(res.json).toHaveBeenCalledWith({
      venueId,
      date: "2026-03-01",
      capacity: 0,
      totalBooked: 0,
      remaining: 0,
      available: false,
    });
  });

  it("sets available false when fully booked", async () => {
    const venueId = "507f1f77bcf86cd799439011";
    mockVenueFindByIdLean({ _id: venueId, capacity: 10, name: "Full" });
    Booking.aggregate.mockResolvedValue([{ _id: null, totalBooked: 10 }]);

    const req = { params: { venueId }, query: { date: "2026-07-20" } };
    const res = mockRes();
    await getVenueAvailability(req, res);

    expect(res.json).toHaveBeenCalledWith({
      venueId,
      date: "2026-07-20",
      capacity: 10,
      totalBooked: 10,
      remaining: 0,
      available: false,
    });
  });

  it("floors remaining at 0 when bookings exceed capacity", async () => {
    const venueId = "507f1f77bcf86cd799439011";
    mockVenueFindByIdLean({ _id: venueId, capacity: 5, name: "Over" });
    Booking.aggregate.mockResolvedValue([{ _id: null, totalBooked: 99 }]);

    const req = { params: { venueId }, query: { date: "2026-08-01" } };
    const res = mockRes();
    await getVenueAvailability(req, res);

    expect(res.json).toHaveBeenCalledWith({
      venueId,
      date: "2026-08-01",
      capacity: 5,
      totalBooked: 99,
      remaining: 0,
      available: false,
    });
  });

  it("returns 500 when aggregate throws", async () => {
    const venueId = "507f1f77bcf86cd799439011";
    mockVenueFindByIdLean({ _id: venueId, capacity: 20, name: "Err" });
    Booking.aggregate.mockRejectedValue(new Error("db down"));

    const req = { params: { venueId }, query: { date: "2026-09-01" } };
    const res = mockRes();
    await getVenueAvailability(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: "Error fetching availability" });
  });
});
