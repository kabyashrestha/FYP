const axios = require("axios");

const KHALTI_BASE_URL = process.env.KHALTI_BASE_URL || "https://dev.khalti.com/api/v2";

function getKhaltiHeaders() {
  const secretKey = process.env.KHALTI_SECRET_KEY;
  if (!secretKey) {
    const err = new Error("KHALTI_SECRET_KEY is not configured.");
    err.statusCode = 500;
    throw err;
  }
  return {
    Authorization: `Key ${secretKey}`,
    "Content-Type": "application/json",
  };
}

const initiateKhaltiPayment = async (req, res) => {
  try {
    const {
      amount,
      purchaseOrderId,
      purchaseOrderName,
      customerInfo,
      returnUrl,
      websiteUrl,
    } = req.body;

    if (!amount || !purchaseOrderId || !purchaseOrderName) {
      return res.status(400).json({
        message: "amount, purchaseOrderId and purchaseOrderName are required.",
      });
    }

    const payload = {
      return_url: returnUrl || `${process.env.CLIENT_URL || "http://localhost:3000"}/payment/khalti/callback`,
      website_url: websiteUrl || process.env.CLIENT_URL || "http://localhost:3000",
      amount: Number(amount),
      purchase_order_id: String(purchaseOrderId),
      purchase_order_name: String(purchaseOrderName),
      customer_info: customerInfo || undefined,
    };

    const response = await axios.post(
      `${KHALTI_BASE_URL}/epayment/initiate/`,
      payload,
      { headers: getKhaltiHeaders() }
    );

    res.json({
      success: true,
      ...response.data,
    });
  } catch (error) {
    console.error("Khalti initiate error:", error.response?.data || error.message);
    const statusCode = error.statusCode || error.response?.status || 500;
    res.status(statusCode).json({
      success: false,
      message:
        error.response?.data?.detail ||
        (Array.isArray(error.response?.data?.amount) ? error.response.data.amount.join(", ") : null) ||
        error.message ||
        "Failed to initiate Khalti payment.",
      error: error.response?.data || null,
    });
  }
};

const lookupKhaltiPayment = async (req, res) => {
  try {
    const { pidx } = req.body;
    if (!pidx) return res.status(400).json({ message: "pidx is required." });

    const response = await axios.post(
      `${KHALTI_BASE_URL}/epayment/lookup/`,
      { pidx },
      { headers: getKhaltiHeaders() }
    );

    res.json({
      success: true,
      ...response.data,
    });
  } catch (error) {
    console.error("Khalti lookup error:", error.response?.data || error.message);
    const statusCode = error.statusCode || error.response?.status || 500;
    res.status(statusCode).json({
      success: false,
      message: error.response?.data?.detail || error.message || "Failed to verify Khalti payment.",
      error: error.response?.data || null,
    });
  }
};

module.exports = {
  initiateKhaltiPayment,
  lookupKhaltiPayment,
};
