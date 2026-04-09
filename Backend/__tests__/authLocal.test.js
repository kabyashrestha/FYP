jest.mock("bcryptjs");
jest.mock("jsonwebtoken");
jest.mock("../models/User");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { register, login, getMe } = require("../controllers/authController");

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe("authController — register / login / getMe", () => {
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    jest.clearAllMocks();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe("register", () => {
    it("returns 400 when a field is missing", async () => {
      const req = { body: { name: "A", email: "a@b.com", password: "x" } };
      const res = mockRes();
      await register(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: "All fields are required" });
      expect(User.findOne).not.toHaveBeenCalled();
    });

    it("returns 400 when email already exists", async () => {
      User.findOne.mockResolvedValue({ _id: "u1" });
      const req = {
        body: { name: "A", email: "a@b.com", password: "secret", phone: "1" },
      };
      const res = mockRes();
      await register(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: "User with this email already exists" });
      expect(User.create).not.toHaveBeenCalled();
    });

    it("returns 201 with user payload on success", async () => {
      User.findOne.mockResolvedValue(null);
      bcrypt.genSalt.mockResolvedValue("salt");
      bcrypt.hash.mockResolvedValue("hashed");
      User.create.mockResolvedValue({
        _id: "new-id",
        name: "N",
        email: "n@b.com",
        phone: "99",
        role: "user",
      });

      const req = {
        body: { name: "N", email: "n@b.com", password: "pw", phone: "99" },
      };
      const res = mockRes();
      await register(req, res);

      expect(User.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "N",
          email: "n@b.com",
          password: "hashed",
          phone: "99",
          role: "user",
        })
      );
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        message: "Registration successful",
        user: {
          id: "new-id",
          name: "N",
          email: "n@b.com",
          phone: "99",
          role: "user",
        },
      });
    });
  });

  describe("login", () => {
    it("returns 400 when email or password missing", async () => {
      const req = { body: { email: "a@b.com" } };
      const res = mockRes();
      await login(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns 401 when user not found", async () => {
      User.findOne.mockResolvedValue(null);
      const req = { body: { email: "a@b.com", password: "x" } };
      const res = mockRes();
      await login(req, res);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it("returns 401 for Google-only user (no password)", async () => {
      User.findOne.mockResolvedValue({ _id: "u1", password: null });
      const req = { body: { email: "a@b.com", password: "x" } };
      const res = mockRes();
      await login(req, res);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ message: "Please login with Google" });
    });

    it("returns 401 when password wrong", async () => {
      User.findOne.mockResolvedValue({
        _id: "u1",
        password: "hash",
        email: "a@b.com",
        name: "A",
        phone: "1",
        role: "user",
      });
      bcrypt.compare.mockResolvedValue(false);
      const req = { body: { email: "a@b.com", password: "wrong" } };
      const res = mockRes();
      await login(req, res);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns token and user on success", async () => {
      User.findOne.mockResolvedValue({
        _id: "u1",
        password: "hash",
        email: "a@b.com",
        name: "A",
        phone: "1",
        role: "vendor",
      });
      bcrypt.compare.mockResolvedValue(true);
      jwt.sign.mockReturnValue("jwt-token");

      const req = { body: { email: "a@b.com", password: "ok" } };
      const res = mockRes();
      await login(req, res);

      expect(jwt.sign).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({
        message: "Login successful",
        token: "jwt-token",
        user: {
          id: "u1",
          name: "A",
          email: "a@b.com",
          phone: "1",
          role: "vendor",
        },
      });
    });
  });

  describe("getMe", () => {
    it("returns user from req.user", () => {
      const req = { user: { id: "1", email: "x@y.com" } };
      const res = mockRes();
      getMe(req, res);
      expect(res.json).toHaveBeenCalledWith({ user: req.user });
    });
  });
});
