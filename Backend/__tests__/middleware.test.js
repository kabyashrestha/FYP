jest.mock("jsonwebtoken");
jest.mock("../models/User");

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const vendorMiddleware = require("../middleware/vendorMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

describe("authMiddleware", () => {
  const next = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    next.mockClear();
  });

  it("returns 401 when Authorization header missing", () => {
    const req = { headers: {} };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("returns 401 when token invalid", () => {
    jwt.verify.mockImplementation(() => {
      throw new Error("bad");
    });
    const req = { headers: { authorization: "Bearer badtoken" } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid token" });
  });

  it("attaches decoded user and calls next for valid JWT", () => {
    jwt.verify.mockReturnValue({ id: "u1", role: "user", email: "a@b.com" });
    const req = { headers: { authorization: "Bearer valid" } };
    const res = { status: jest.fn(), json: jest.fn() };
    authMiddleware(req, res, next);
    expect(req.user).toEqual({ id: "u1", role: "user", email: "a@b.com" });
    expect(next).toHaveBeenCalled();
  });
});

describe("vendorMiddleware", () => {
  const next = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    next.mockClear();
  });

  it("returns 403 when role is not vendor", () => {
    jwt.verify.mockReturnValue({ id: "u1", role: "user" });
    const req = { headers: { authorization: "Bearer t" } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    vendorMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("calls next for vendor role", () => {
    jwt.verify.mockReturnValue({ id: "u1", role: "vendor" });
    const req = { headers: { authorization: "Bearer t" } };
    const res = { status: jest.fn(), json: jest.fn() };
    vendorMiddleware(req, res, next);
    expect(req.user.role).toBe("vendor");
    expect(next).toHaveBeenCalled();
  });
});

describe("adminMiddleware", () => {
  const next = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    next.mockClear();
  });

  it("returns 403 when JWT role is not admin", async () => {
    jwt.verify.mockReturnValue({ id: "u1", role: "user" });
    const req = { headers: { authorization: "Bearer t" } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    await adminMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("calls next when JWT role is admin", async () => {
    jwt.verify.mockReturnValue({
      id: "admin1",
      role: "admin",
      email: "a@b.com",
      name: "Admin",
    });
    const req = { headers: { authorization: "Bearer t" } };
    const res = { status: jest.fn(), json: jest.fn() };
    await adminMiddleware(req, res, next);
    expect(req.user.role).toBe("admin");
    expect(next).toHaveBeenCalled();
  });

  it("resolves dev admin token with DB user when User.findOne succeeds", async () => {
    jwt.verify.mockReset();
    User.findOne.mockResolvedValue({
      _id: "507f1f77bcf86cd799439011",
      email: "kabya1@gmail.com",
      name: "Kabya Admin",
      role: "admin",
      save: jest.fn(),
    });

    const req = { headers: { authorization: "Bearer admin-jwt-token" } };
    const res = { status: jest.fn(), json: jest.fn() };
    await adminMiddleware(req, res, next);

    expect(User.findOne).toHaveBeenCalledWith({ email: "kabya1@gmail.com" });
    expect(req.user.role).toBe("admin");
    expect(next).toHaveBeenCalled();
  });
});
