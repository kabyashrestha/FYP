jest.mock("jsonwebtoken");
jest.mock("../models/User");
jest.mock("passport", () => ({
  use: jest.fn(),
}));

const jwt = require("jsonwebtoken");
const User = require("../models/User");
const passport = require("passport");

let googleVerify;

jest.mock("passport-google-oauth20", () => ({
  Strategy: jest.fn().mockImplementation((options, verify) => {
    googleVerify = verify;
    return {};
  }),
}));

const { Strategy: GoogleStrategy } = require("passport-google-oauth20");
const { googleCallback } = require("../controllers/authController");

function mockRes() {
  const res = {};
  res.redirect = jest.fn().mockReturnValue(res);
  return res;
}

function baseProfile(overrides = {}) {
  return {
    id: "google-sub-1",
    displayName: "Test User",
    emails: [{ value: "user@example.com" }],
    photos: [{ value: "https://photo.test/1.jpg" }],
    ...overrides,
  };
}

describe("googleCallback (authController)", () => {
  const originalClientUrl = process.env.CLIENT_URL;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.CLIENT_URL = "http://localhost:VITE";
    jwt.sign.mockReturnValue("mock.jwt.token");
  });

  afterEach(() => {
    if (originalClientUrl === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = originalClientUrl;
  });

  it("signs JWT with user claims and redirects with token", () => {
    const req = {
      user: {
        _id: "64abc123def4567890123456",
        email: "u@example.com",
        name: "U Name",
        role: "vendor",
      },
    };
    const res = mockRes();

    googleCallback(req, res);

    expect(jwt.sign).toHaveBeenCalledWith(
      {
        id: "64abc123def4567890123456",
        email: "u@example.com",
        name: "U Name",
        role: "vendor",
      },
      expect.any(String),
      { expiresIn: "7d" }
    );
    expect(res.redirect).toHaveBeenCalledWith(
      "http://localhost:VITE/oauth-success?token=mock.jwt.token"
    );
  });

  it("defaults role to user when missing on req.user", () => {
    const req = {
      user: {
        _id: "507f1f77bcf86cd799439011",
        email: "g@example.com",
        name: "Google Only",
      },
    };
    const res = mockRes();

    googleCallback(req, res);

    expect(jwt.sign).toHaveBeenCalledWith(
      expect.objectContaining({ role: "user" }),
      expect.any(String),
      { expiresIn: "7d" }
    );
  });

  it("uses default CLIENT_URL when env is unset", () => {
    delete process.env.CLIENT_URL;
    const req = {
      user: { _id: "1", email: "a@b.c", name: "N", role: "user" },
    };
    const res = mockRes();

    googleCallback(req, res);

    expect(res.redirect).toHaveBeenCalledWith(
      "http://localhost:3000/oauth-success?token=mock.jwt.token"
    );
  });
});

describe("setupPassport Google strategy verify", () => {
  let consoleLogSpy;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    jest.clearAllMocks();
    passport.use.mockClear();
    GoogleStrategy.mockClear();
    googleVerify = undefined;
    process.env.GOOGLE_CLIENT_ID = "test-client-id";
    process.env.GOOGLE_CLIENT_SECRET = "test-secret";
    process.env.GOOGLE_CALLBACK_URL = "http://localhost:3001/auth/google/callback";
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
  });

  it("registers Strategy with env callback URL and calls passport.use", () => {
    jest.isolateModules(() => {
      require("../config/passport")();
    });

    expect(GoogleStrategy).toHaveBeenCalledTimes(1);
    const [options] = GoogleStrategy.mock.calls[0];
    expect(options).toMatchObject({
      clientID: "test-client-id",
      clientSecret: "test-secret",
      callbackURL: "http://localhost:3001/auth/google/callback",
    });
    expect(passport.use).toHaveBeenCalledTimes(1);
    expect(typeof googleVerify).toBe("function");
  });

  it("defaults callbackURL when GOOGLE_CALLBACK_URL is unset", () => {
    delete process.env.GOOGLE_CALLBACK_URL;
    jest.isolateModules(() => {
      require("../config/passport")();
    });
    const [options] = GoogleStrategy.mock.calls[0];
    expect(options.callbackURL).toBe("http://localhost:3001/auth/google/callback");
  });

  it("returns error when Google profile has no email", async () => {
    jest.isolateModules(() => {
      require("../config/passport")();
    });
    const done = jest.fn();
    const profile = baseProfile({ emails: [] });

    await googleVerify("at", "rt", profile, done);

    expect(done).toHaveBeenCalledWith(expect.any(Error), null);
    expect(done.mock.calls[0][0].message).toBe("No email from Google");
    expect(User.findOne).not.toHaveBeenCalled();
  });

  it("returns existing user matched by googleId", async () => {
    const existing = { _id: "u1", email: "user@example.com", googleId: "google-sub-1" };
    User.findOne = jest
      .fn()
      .mockImplementationOnce(() => Promise.resolve(existing))
      .mockImplementation(() => Promise.resolve(null));

    jest.isolateModules(() => {
      require("../config/passport")();
    });
    const done = jest.fn();

    await googleVerify("at", "rt", baseProfile(), done);

    expect(User.findOne).toHaveBeenCalledWith({ googleId: "google-sub-1" });
    expect(done).toHaveBeenCalledWith(null, existing);
  });

  it("links googleId to existing email user and saves", async () => {
    const linkUser = {
      _id: "u2",
      email: "user@example.com",
      name: "",
      avatar: "",
      save: jest.fn().mockResolvedValue(undefined),
    };
    User.findOne = jest
      .fn()
      .mockImplementationOnce(() => Promise.resolve(null))
      .mockImplementationOnce(() => Promise.resolve(linkUser));

    jest.isolateModules(() => {
      require("../config/passport")();
    });
    const done = jest.fn();

    await googleVerify("at", "rt", baseProfile({ displayName: "DN" }), done);

    expect(User.findOne).toHaveBeenNthCalledWith(1, { googleId: "google-sub-1" });
    expect(User.findOne).toHaveBeenNthCalledWith(2, { email: "user@example.com" });
    expect(linkUser.googleId).toBe("google-sub-1");
    expect(linkUser.avatar).toBe("https://photo.test/1.jpg");
    expect(linkUser.name).toBe("DN");
    expect(linkUser.save).toHaveBeenCalled();
    expect(done).toHaveBeenCalledWith(null, linkUser);
    expect(User.create).not.toHaveBeenCalled();
  });

  it("creates new user when no googleId or email match", async () => {
    const created = {
      _id: "newid",
      googleId: "google-sub-1",
      email: "user@example.com",
      name: "Test User",
    };
    User.findOne = jest.fn().mockResolvedValue(null);
    User.create = jest.fn().mockResolvedValue(created);

    jest.isolateModules(() => {
      require("../config/passport")();
    });
    const done = jest.fn();

    await googleVerify("at", "rt", baseProfile(), done);

    expect(User.create).toHaveBeenCalledWith({
      googleId: "google-sub-1",
      name: "Test User",
      email: "user@example.com",
      avatar: "https://photo.test/1.jpg",
      role: "user",
    });
    expect(done).toHaveBeenCalledWith(null, created);
  });

  it("calls done with error when User.create fails", async () => {
    const dbErr = new Error("duplicate key");
    User.findOne = jest.fn().mockResolvedValue(null);
    User.create = jest.fn().mockRejectedValue(dbErr);

    jest.isolateModules(() => {
      require("../config/passport")();
    });
    const done = jest.fn();

    await googleVerify("at", "rt", baseProfile(), done);

    expect(done).toHaveBeenCalledWith(dbErr, null);
  });
});

describe("setupPassport without Google credentials", () => {
  it("does not register strategy when GOOGLE_CLIENT_ID is missing", () => {
    jest.isolateModules(() => {
      const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});
      jest.doMock("dotenv", () => ({ config: jest.fn() }));
      jest.doMock("passport", () => ({ use: jest.fn() }));
      jest.doMock("passport-google-oauth20", () => ({
        Strategy: jest.fn(),
      }));

      delete process.env.GOOGLE_CLIENT_ID;
      delete process.env.GOOGLE_CLIENT_SECRET;

      const passportFresh = require("passport");
      const { Strategy } = require("passport-google-oauth20");
      const setupPassport = require("../config/passport");

      setupPassport();

      try {
        expect(console.error).toHaveBeenCalled();
        expect(passportFresh.use).not.toHaveBeenCalled();
        expect(Strategy).not.toHaveBeenCalled();
      } finally {
        errSpy.mockRestore();
      }
    });
  });
});
