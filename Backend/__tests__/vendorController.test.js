jest.mock("../models/VendorApplication");
jest.mock("../models/User");
jest.mock("../models/Venue");
jest.mock("../models/VenueCategory");
jest.mock("../utils/vendorVenueUtils", () => ({
  getRelativeDocPath: jest.fn((p) => `vendor-documents/${require("path").basename(p)}`),
  normalizeRoomPricing: jest.fn(),
  getLowestRoomPrice: jest.fn(),
}));

const VendorApplication = require("../models/VendorApplication");
const User = require("../models/User");
const Venue = require("../models/Venue");
const VenueCategory = require("../models/VenueCategory");
const { getRelativeDocPath, normalizeRoomPricing, getLowestRoomPrice } = require("../utils/vendorVenueUtils");
const {
  submitApplication,
  getMyVenues,
  getMyVenueById,
  createMyVenue,
  updateMyVenue,
} = require("../controllers/vendorController");

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.set = jest.fn().mockReturnValue(res);
  return res;
}

describe("vendorController", () => {
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    jest.clearAllMocks();
    normalizeRoomPricing.mockReturnValue({
      single: 0,
      double: 0,
      twin: 0,
      triple: 0,
      deluxe: 0,
      executive: 0,
      suite: 0,
    });
    getLowestRoomPrice.mockReturnValue(0);
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe("submitApplication", () => {
    it("returns 401 without user id", async () => {
      const req = { user: null, body: {}, file: {} };
      const res = mockRes();
      await submitApplication(req, res);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns 400 when required body fields missing", async () => {
      const req = { user: { id: "u1" }, body: { fullName: "A" }, file: { path: "/x" } };
      const res = mockRes();
      await submitApplication(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 400 when document file missing", async () => {
      const req = {
        user: { id: "u1" },
        body: { fullName: "A", hotelOrVenueName: "H", idNumber: "1" },
        file: null,
      };
      const res = mockRes();
      await submitApplication(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 404 when user not in database", async () => {
      User.findById.mockResolvedValue(null);
      const req = {
        user: { id: "u1" },
        body: { fullName: "A", hotelOrVenueName: "H", idNumber: "1" },
        file: { path: "/tmp/doc.jpg" },
      };
      const res = mockRes();
      await submitApplication(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns 400 when pending application exists", async () => {
      User.findById.mockResolvedValue({ _id: "u1" });
      VendorApplication.findOne.mockResolvedValue({ _id: "pending" });
      const req = {
        user: { id: "u1" },
        body: { fullName: "A", hotelOrVenueName: "H", idNumber: "1" },
        file: { path: "/tmp/doc.jpg" },
      };
      const res = mockRes();
      await submitApplication(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: "You already have a pending application.",
      });
    });

    it("returns 201 with document URL on success", async () => {
      User.findById.mockResolvedValue({ _id: "u1" });
      VendorApplication.findOne.mockResolvedValue(null);
      VendorApplication.create.mockResolvedValue({
        _id: "app1",
        fullName: "A",
        hotelOrVenueName: "H",
        idNumber: "1",
        status: "pending",
        createdAt: new Date("2026-01-01"),
      });

      const req = {
        user: { id: "u1" },
        body: { fullName: "  A  ", hotelOrVenueName: "  H  ", idNumber: "  1  " },
        file: { path: "/tmp/doc.jpg" },
      };
      const res = mockRes();
      await submitApplication(req, res);

      expect(getRelativeDocPath).toHaveBeenCalledWith("/tmp/doc.jpg");
      expect(VendorApplication.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "u1",
          fullName: "A",
          hotelOrVenueName: "H",
          idNumber: "1",
          status: "pending",
        })
      );
      expect(res.status).toHaveBeenCalledWith(201);
      const payload = res.json.mock.calls[0][0];
      expect(payload.application.documentImagePath).toContain("/uploads/vendor-documents/doc.jpg");
    });
  });

  describe("getMyVenues", () => {
    it("returns 401 without vendor id", async () => {
      const req = { user: {} };
      const res = mockRes();
      await getMyVenues(req, res);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns venues for vendor", async () => {
      const venues = [{ _id: "v1" }];
      const chain = {};
      chain.populate = jest.fn(() => chain);
      chain.sort = jest.fn(() => chain);
      chain.then = (fn) => Promise.resolve(venues).then(fn);
      Venue.find.mockReturnValue(chain);

      const req = { user: { id: "vendor1" } };
      const res = mockRes();
      await getMyVenues(req, res);

      expect(Venue.find).toHaveBeenCalledWith({ vendor: "vendor1" });
      expect(res.set).toHaveBeenCalledWith("Cache-Control", "no-store, no-cache, must-revalidate");
      expect(res.json).toHaveBeenCalledWith(venues);
    });
  });

  describe("getMyVenueById", () => {
    it("returns 404 when venue not owned", async () => {
      const q3 = { then: (fn) => Promise.resolve(null).then(fn) };
      const q2 = { populate: jest.fn(() => q3) };
      const q1 = { populate: jest.fn(() => q2) };
      Venue.findOne.mockReturnValue(q1);
      const req = { user: { id: "vendor1" }, params: { venueId: "v1" } };
      const res = mockRes();
      await getMyVenueById(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns venue document", async () => {
      const doc = { _id: "v1", name: "Hall" };
      const q3 = { then: (fn) => Promise.resolve(doc).then(fn) };
      const q2 = { populate: jest.fn(() => q3) };
      const q1 = { populate: jest.fn(() => q2) };
      Venue.findOne.mockReturnValue(q1);
      const req = { user: { id: "vendor1" }, params: { venueId: "v1" } };
      const res = mockRes();
      await getMyVenueById(req, res);
      expect(res.json).toHaveBeenCalledWith(doc);
    });
  });
});
