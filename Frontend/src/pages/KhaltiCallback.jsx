import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";

const KhaltiCallback = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [message, setMessage] = useState("Verifying Khalti payment...");

  useEffect(() => {
    const verifyAndBook = async () => {
      const params = new URLSearchParams(location.search);
      const pidx = params.get("pidx");

      if (!pidx) {
        setMessage("Invalid payment callback. PIDX missing.");
        return;
      }

      const token = sessionStorage.getItem("token");
      const headers = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;

      try {
        let lookupResponse;
        try {
          lookupResponse = await axios.post("/api/payments/khalti/lookup", { pidx }, { headers });
        } catch (firstErr) {
          if (firstErr.response?.status === 404 || firstErr.code === "ERR_NETWORK") {
            lookupResponse = await axios.post("http://127.0.0.1:3001/api/payments/khalti/lookup", { pidx }, { headers });
          } else {
            throw firstErr;
          }
        }

        const paymentStatus = lookupResponse?.data?.status;
        if (paymentStatus !== "Completed") {
          setMessage(`Payment not completed. Current status: ${paymentStatus || "Unknown"}`);
          return;
        }

        const rawPending = sessionStorage.getItem("khaltiPendingBooking");
        const pending = rawPending ? JSON.parse(rawPending) : null;
        if (!pending?.bookingPayload || pending.pidx !== pidx) {
          setMessage("Payment verified but booking data is missing. Please contact support.");
          return;
        }

        const finalPayload = {
          ...pending.bookingPayload,
          specialRequests: `Payment: Khalti Completed | PIDX: ${pidx} | Transaction: ${lookupResponse.data.transaction_id || "-"}`,
        };

        let bookingResponse;
        try {
          bookingResponse = await axios.post("/api/bookings", finalPayload, { headers });
        } catch (firstErr) {
          if (firstErr.response?.status === 404 || firstErr.code === "ERR_NETWORK") {
            bookingResponse = await axios.post("http://127.0.0.1:3001/api/bookings", finalPayload, { headers });
          } else {
            throw firstErr;
          }
        }

        if (bookingResponse?.data?.success) {
          sessionStorage.removeItem("khaltiPendingBooking");
          setMessage("Payment verified and booking confirmed. Redirecting...");
          alert("Payment successful! Your booking has been confirmed.");
          setTimeout(() => navigate("/venue"), 1800);
        } else {
          setMessage(`Booking failed after payment: ${bookingResponse?.data?.message || "Unknown error"}`);
        }
      } catch (error) {
        console.error("Khalti callback error:", error);
        setMessage(error?.response?.data?.message || "Could not verify payment. Please contact support.");
      }
    };

    verifyAndBook();
  }, [location.search, navigate]);

  return (
    <div className="lumina-page flex items-center justify-center p-6">
      <div className="lumina-card max-w-lg w-full p-8 text-center">
        <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-4 border-[#10B981] border-t-transparent" />
        <h1 className="text-2xl font-bold text-slate-900 mb-3">Khalti Payment Status</h1>
        <p className="text-slate-700">{message}</p>
      </div>
    </div>
  );
};

export default KhaltiCallback;
