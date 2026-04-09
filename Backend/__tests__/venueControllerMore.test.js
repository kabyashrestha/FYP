jest.mock("../models/Venue");
jest.mock("../models/VenueCategory");
jest.mock("../models/Booking");
jest.mock("../models/Review");

const Venue = require("../models/Venue");
const Review = require("../models/Review");
const Booking = require("../models/Booking");
const {
  getPublicVenues,
  getVenueReviews,
  getLatestReviews,
  createVenueReview,
  getPopularVenues,
} = require("../controllers/venueController");

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

function venueListQuery(result) {
  const q = {};
  q.populate = jest.fn(() => q);
  q.sort = jest.fn(() => q);
  q.lean = jest.fn().mockResolvedValue(result);
  return q;
}

describe("venueController — public list, reviews, popular", () => {
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    jest.clearAllMocks();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe("getPublicVenues", () => {
    it("applies city and categoryId filters", async () => {
      Venue.find.mockReturnValue(venueListQuery([]));
      const req = { query: { city: "KTM", categoryId: "cat1" } };
      const res = mockRes();
      await getPublicVenues(req, res);
      expect(Venue.find).toHaveBeenCalledWith({ city: "KTM", category: "cat1" });
      expect(res.json).toHaveBeenCalledWith([]);
    });

    it("uses empty filter when no query params", async () => {
      Venue.find.mockReturnValue(venueListQuery([{ _id: "v1" }]));
      const req = { query: {} };
      const res = mockRes();
      await getPublicVenues(req, res);
      expect(Venue.find).toHaveBeenCalledWith({});
      expect(res.json).toHaveBeenCalledWith([{ _id: "v1" }]);
    });
  });

  describe("getVenueReviews", () => {
    const venueId = "507f1f77bcf86cd799439011";

    it("returns 404 when venue missing", async () => {
      Venue.findById.mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(null),
        }),
      });
      const req = { params: { venueId } };
      const res = mockRes();
      await getVenueReviews(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("returns reviews, average, and total", async () => {
      Venue.findById.mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({ _id: venueId }),
        }),
      });
      const reviewsRaw = [
        {
          _id: "r1",
          venue: venueId,
          user: { name: "U1" },
          rating: 4,
          reviewText: "Nice",
          reviewerName: "",
          createdAt: new Date(),
        },
      ];
      const rChain = {};
      rChain.populate = jest.fn(() => rChain);
      rChain.sort = jest.fn(() => rChain);
      rChain.lean = jest.fn().mockResolvedValue(reviewsRaw);
      Review.find.mockReturnValue(rChain);
      Review.aggregate.mockResolvedValue([{ _id: null, averageRating: 4.2, totalReviews: 3 }]);

      const req = { params: { venueId } };
      const res = mockRes();
      await getVenueReviews(req, res);

      expect(res.json).toHaveBeenCalledWith({
        reviews: [
          expect.objectContaining({
            _id: "r1",
            rating: 4,
            reviewerName: "U1",
          }),
        ],
        averageRating: 4.2,
        totalReviews: 3,
      });
    });
  });

  describe("getLatestReviews", () => {
    it("clamps limit between 1 and 10", async () => {
      const chain = {};
      chain.populate = jest.fn(() => chain);
      chain.sort = jest.fn(() => chain);
      chain.limit = jest.fn(() => chain);
      chain.lean = jest.fn().mockResolvedValue([]);
      Review.find.mockReturnValue(chain);

      const req = { query: { limit: "999" } };
      const res = mockRes();
      await getLatestReviews(req, res);
      expect(chain.limit).toHaveBeenCalledWith(10);
    });

    it("defaults limit to 3", async () => {
      const chain = {};
      chain.populate = jest.fn(() => chain);
      chain.sort = jest.fn(() => chain);
      chain.limit = jest.fn(() => chain);
      chain.lean = jest.fn().mockResolvedValue([]);
      Review.find.mockReturnValue(chain);

      const req = { query: {} };
      const res = mockRes();
      await getLatestReviews(req, res);
      expect(chain.limit).toHaveBeenCalledWith(3);
    });
  });

  describe("createVenueReview", () => {
    const venueId = "507f1f77bcf86cd799439011";

    it("returns 404 when venue not found", async () => {
      Venue.findById.mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(null),
        }),
      });
      const req = { params: { venueId }, body: { rating: 5 }, user: null };
      const res = mockRes();
      await createVenueReview(req, res);
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it("clamps rating to 1–5 and creates review", async () => {
      Venue.findById.mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue({ _id: venueId }),
        }),
      });
      const created = { _id: "rev1" };
      Review.create.mockResolvedValue(created);
      const populated = {
        _id: "rev1",
        venue: venueId,
        user: null,
        rating: 1,
        reviewText: "",
        reviewerName: "Guest",
        createdAt: new Date(),
      };
      Review.findById.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue(populated),
        }),
      });

      const req = {
        params: { venueId },
        body: { rating: 0, reviewerName: "  Sam  " },
        user: null,
      };
      const res = mockRes();
      await createVenueReview(req, res);

      expect(Review.create).toHaveBeenCalledWith(
        expect.objectContaining({
          rating: 1,
          reviewerName: "Sam",
        })
      );
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  describe("getPopularVenues", () => {
    it("merges booking stats, filters venues without image, respects limit", async () => {
      const v1 = {
        _id: "v1",
        name: "A",
        city: "X",
        images: ["/a.jpg"],
        capacity: 10,
        pricePerDay: 100,
        isActive: true,
      };
      const v2 = {
        _id: "v2",
        name: "B",
        city: "Y",
        images: [],
        capacity: 5,
        pricePerDay: 50,
        isActive: true,
      };
      Booking.aggregate.mockResolvedValue([
        { _id: "v1", totalBookings: 5, totalGuests: 20 },
        { _id: "v2", totalBookings: 1, totalGuests: 2 },
      ]);
      Venue.find.mockReturnValue({
        select: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([v1, v2]),
        }),
      });

      const req = { query: { limit: "1" } };
      const res = mockRes();
      await getPopularVenues(req, res);

      const payload = res.json.mock.calls[0][0];
      expect(payload.venues).toHaveLength(1);
      expect(payload.venues[0]._id).toBe("v1");
      expect(payload.venues[0].totalBookings).toBe(5);
    });
  });
});
