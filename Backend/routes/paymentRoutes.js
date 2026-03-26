const express = require("express");
const { initiateKhaltiPayment, lookupKhaltiPayment } = require("../controllers/paymentController");

const router = express.Router();

router.post("/khalti/initiate", initiateKhaltiPayment);
router.post("/khalti/lookup", lookupKhaltiPayment);

module.exports = router;
