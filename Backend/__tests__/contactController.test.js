jest.mock("../models/ContactMessage");

const ContactMessage = require("../models/ContactMessage");
const { submitContactMessage } = require("../controllers/contactController");

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe("submitContactMessage", () => {
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    jest.clearAllMocks();
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("returns 400 when name, email, or message missing", async () => {
    const req = { body: { name: "A", email: "a@b.com" } };
    const res = mockRes();
    await submitContactMessage(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Name, email and message are required",
    });
    expect(ContactMessage.create).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid email format", async () => {
    const req = { body: { name: "A", email: "not-an-email", message: "Hi" } };
    const res = mockRes();
    await submitContactMessage(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: "Please enter a valid email address",
    });
  });

  it("normalizes email to lowercase and returns 201", async () => {
    const saved = { _id: "m1", name: "A", email: "a@b.com", message: "Hello" };
    ContactMessage.create.mockResolvedValue(saved);

    const req = { body: { name: "  A  ", email: "  A@B.COM  ", message: "  Hello  " } };
    const res = mockRes();
    await submitContactMessage(req, res);

    expect(ContactMessage.create).toHaveBeenCalledWith({
      name: "A",
      email: "a@b.com",
      message: "Hello",
    });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      message: "Message sent successfully",
      contactMessage: saved,
    });
  });

  it("returns 500 when create throws", async () => {
    ContactMessage.create.mockRejectedValue(new Error("db"));
    const req = { body: { name: "A", email: "a@b.com", message: "M" } };
    const res = mockRes();
    await submitContactMessage(req, res);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ message: "Failed to send message" });
  });
});
