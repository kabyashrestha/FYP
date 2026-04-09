jest.mock("axios");

const axios = require("axios");
const { initiateKhaltiPayment, lookupKhaltiPayment } = require("../controllers/paymentController");

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe("paymentController — Khalti", () => {
  const originalSecret = process.env.KHALTI_SECRET_KEY;
  const originalClient = process.env.CLIENT_URL;
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    jest.clearAllMocks();
    process.env.KHALTI_SECRET_KEY = "test_khalti_secret";
    process.env.CLIENT_URL = "http://localhost:3000";
    axios.post.mockResolvedValue({ data: {} });
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    if (originalSecret === undefined) delete process.env.KHALTI_SECRET_KEY;
    else process.env.KHALTI_SECRET_KEY = originalSecret;
    if (originalClient === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = originalClient;
  });

  describe("initiateKhaltiPayment", () => {
    it("returns 400 when amount is missing", async () => {
      const req = {
        body: { purchaseOrderId: "o1", purchaseOrderName: "Booking" },
      };
      const res = mockRes();
      await initiateKhaltiPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: "amount, purchaseOrderId and purchaseOrderName are required.",
      });
      expect(axios.post).not.toHaveBeenCalled();
    });

    it("returns 400 when purchaseOrderId is missing", async () => {
      const req = { body: { amount: 1000, purchaseOrderName: "Booking" } };
      const res = mockRes();
      await initiateKhaltiPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(axios.post).not.toHaveBeenCalled();
    });

    it("returns 400 when purchaseOrderName is missing", async () => {
      const req = { body: { amount: 1000, purchaseOrderId: "o1" } };
      const res = mockRes();
      await initiateKhaltiPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(axios.post).not.toHaveBeenCalled();
    });

    it("rejects amount 0 as invalid", async () => {
      const req = {
        body: { amount: 0, purchaseOrderId: "o1", purchaseOrderName: "x" },
      };
      const res = mockRes();
      await initiateKhaltiPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(axios.post).not.toHaveBeenCalled();
    });

    it("posts initiate payload with defaults and forwards Khalti response", async () => {
      axios.post.mockResolvedValue({
        data: { payment_url: "https://pay.test/p", pidx: "pidx-1" },
      });

      const req = {
        body: {
          amount: "1500",
          purchaseOrderId: 42,
          purchaseOrderName: "Venue",
        },
      };
      const res = mockRes();
      await initiateKhaltiPayment(req, res);

      expect(axios.post).toHaveBeenCalledTimes(1);
      const [url, payload, config] = axios.post.mock.calls[0];
      expect(url).toMatch(/\/epayment\/initiate\/?$/);
      expect(payload).toEqual({
        return_url: "http://localhost:3000/payment/khalti/callback",
        website_url: "http://localhost:3000",
        amount: 1500,
        purchase_order_id: "42",
        purchase_order_name: "Venue",
        customer_info: undefined,
      });
      expect(config.headers.Authorization).toBe("Key test_khalti_secret");
      expect(config.headers["Content-Type"]).toBe("application/json");

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        payment_url: "https://pay.test/p",
        pidx: "pidx-1",
      });
    });

    it("uses custom returnUrl and websiteUrl when provided", async () => {
      const req = {
        body: {
          amount: 100,
          purchaseOrderId: "o1",
          purchaseOrderName: "N",
          returnUrl: "https://app.example/cb",
          websiteUrl: "https://app.example",
          customerInfo: { name: "A", email: "a@b.co", phone: "980" },
        },
      };
      const res = mockRes();
      await initiateKhaltiPayment(req, res);

      expect(axios.post.mock.calls[0][1]).toMatchObject({
        return_url: "https://app.example/cb",
        website_url: "https://app.example",
        customer_info: { name: "A", email: "a@b.co", phone: "980" },
      });
    });

    it("returns 500 when KHALTI_SECRET_KEY is not set", async () => {
      delete process.env.KHALTI_SECRET_KEY;

      const req = {
        body: { amount: 100, purchaseOrderId: "o1", purchaseOrderName: "x" },
      };
      const res = mockRes();
      await initiateKhaltiPayment(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: "KHALTI_SECRET_KEY is not configured.",
        })
      );
    });

    it("maps API error detail and status from axios response", async () => {
      const err = new Error("fail");
      err.response = { status: 400, data: { detail: "Invalid amount" } };
      axios.post.mockRejectedValueOnce(err);

      const req = {
        body: { amount: 100, purchaseOrderId: "o1", purchaseOrderName: "x" },
      };
      const res = mockRes();
      await initiateKhaltiPayment(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Invalid amount",
        error: { detail: "Invalid amount" },
      });
    });

    it("joins amount validation array from Khalti when present", async () => {
      const err = new Error("bad");
      err.response = {
        status: 422,
        data: { amount: ["too small", "must be integer"] },
      };
      axios.post.mockRejectedValueOnce(err);

      const req = {
        body: { amount: 100, purchaseOrderId: "o1", purchaseOrderName: "x" },
      };
      const res = mockRes();
      await initiateKhaltiPayment(req, res);

      expect(res.status).toHaveBeenCalledWith(422);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "too small, must be integer",
        error: err.response.data,
      });
    });
  });

  describe("lookupKhaltiPayment", () => {
    it("returns 400 when pidx is missing", async () => {
      const req = { body: {} };
      const res = mockRes();
      await lookupKhaltiPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: "pidx is required." });
      expect(axios.post).not.toHaveBeenCalled();
    });

    it("posts lookup and returns merged data", async () => {
      axios.post.mockResolvedValue({
        data: {
          status: "Completed",
          transaction_id: "tx-99",
        },
      });

      const req = { body: { pidx: "pidx-abc" } };
      const res = mockRes();
      await lookupKhaltiPayment(req, res);

      expect(axios.post).toHaveBeenCalledTimes(1);
      const [url, body, config] = axios.post.mock.calls[0];
      expect(url).toMatch(/\/epayment\/lookup\/?$/);
      expect(body).toEqual({ pidx: "pidx-abc" });
      expect(config.headers.Authorization).toBe("Key test_khalti_secret");

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        status: "Completed",
        transaction_id: "tx-99",
      });
    });

    it("returns error response when lookup fails", async () => {
      const err = new Error("lookup failed");
      err.response = { status: 404, data: { detail: "Not found" } };
      axios.post.mockRejectedValueOnce(err);

      const req = { body: { pidx: "bad" } };
      const res = mockRes();
      await lookupKhaltiPayment(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Not found",
        error: { detail: "Not found" },
      });
    });

    it("uses error message when response has no detail", async () => {
      axios.post.mockRejectedValueOnce(new Error("Network down"));

      const req = { body: { pidx: "x" } };
      const res = mockRes();
      await lookupKhaltiPayment(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: "Network down",
        error: null,
      });
    });
  });
});
