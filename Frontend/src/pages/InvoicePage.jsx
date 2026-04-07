import React, { useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaArrowLeft, FaDownload } from "react-icons/fa";

const InvoicePage = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const booking = state?.booking;
  const user = JSON.parse(sessionStorage.getItem("user") || "{}");
  const invoiceRef = useRef(null);

  const formatDate = (d) => {
    if (!d) return "—";
    const date = new Date(d);
    return isNaN(date.getTime())
      ? "—"
      : date.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        });
  };

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <p className="text-slate-600 mb-4 text-lg">No invoice data found.</p>
          <button
            onClick={() => navigate("/user-dashboard")}
            className="px-6 py-3 bg-[#1E40AF] text-white rounded-lg font-semibold hover:bg-[#1E3A8A] transition-colors"
          >
            Go to My Bookings
          </button>
        </div>
      </div>
    );
  }

  const b = booking;
  const invoiceNo = `INV-${String(b._id).slice(-8).toUpperCase()}`;
  const venueName = b.venue?.name || "Venue";
  const venueAddress =
    [b.venue?.address, b.venue?.city].filter(Boolean).join(", ") || "—";
  const eventDate = formatDate(b.eventDate);
  const guests = b.guestCount ?? "—";
  const checkIn = b.checkInTime || "—";
  const checkOut = b.checkOutTime || "—";
  const contactName = b.contactName || user?.name || "—";
  const contactEmail = b.contactEmail || user?.email || "—";
  const contactPhone = b.contactPhone || "—";
  const bookedOn = formatDate(b.createdAt);
  const venuePrice =
    b.venue?.pricePerDay != null ? Number(b.venue.pricePerDay) : null;
  const foodCost = b.totalFoodCost != null ? Number(b.totalFoodCost) : null;
  const totalAmount = Number(b.totalAmount || 0);
  const status = b.status
    ? b.status.charAt(0).toUpperCase() + b.status.slice(1)
    : "—";

  const statusBg = {
    Confirmed: { bg: "#d1fae5", text: "#065f46", border: "#6ee7b7" },
    Pending: { bg: "#fef3c7", text: "#92400e", border: "#fcd34d" },
    Completed: { bg: "#e2e8f0", text: "#334155", border: "#94a3b8" },
    Cancelled: { bg: "#ffe4e6", text: "#9f1239", border: "#fda4af" },
  };
  const sColor = statusBg[status] || statusBg.Pending;

  const handleDownload = () => {
    window.print();
  };

  return (
    <>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          html, body { background: #fff !important; margin: 0 !important; padding: 0 !important; }
          .invoice-page-wrapper { padding: 0 !important; min-height: auto !important; background: #fff !important; }
          .invoice-paper { box-shadow: none !important; border: none !important; border-radius: 0 !important; max-width: 100% !important; margin: 0 !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      <div className="invoice-page-wrapper min-h-screen bg-slate-100 py-8 px-4">
        {/* Action buttons */}
        <div className="no-print max-w-[780px] mx-auto mb-6 flex items-center justify-between">
          <button
            onClick={() => navigate("/user-dashboard")}
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-700 font-semibold hover:bg-slate-50 shadow-sm transition-colors"
          >
            <FaArrowLeft size={14} /> Back to Bookings
          </button>
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 px-6 py-2.5 bg-[#1E40AF] text-white rounded-xl font-semibold hover:bg-[#1E3A8A] shadow-sm transition-colors"
          >
            <FaDownload size={14} /> Download PDF
          </button>
        </div>

        {/* Invoice paper */}
        <div
          ref={invoiceRef}
          className="invoice-paper max-w-[780px] mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden"
        >
          {/* Header */}
          <div
            style={{ background: "#1E40AF" }}
            className="px-10 py-8 text-white"
          >
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-4xl font-extrabold tracking-tight">
                  Lumina
                </h1>
                <p style={{ color: "#93c5fd" }} className="text-sm mt-1">
                  Venue Booking Platform
                </p>
                <p style={{ color: "#93c5fd" }} className="text-xs mt-0.5">
                  info@lumina.com &nbsp;|&nbsp; +977 015708624
                </p>
              </div>
              <div className="text-right">
                <h2
                  className="text-2xl font-extrabold tracking-[3px] uppercase"
                  style={{ letterSpacing: "3px" }}
                >
                  INVOICE
                </h2>
                <p style={{ color: "#93c5fd" }} className="text-sm mt-2 font-medium">
                  {invoiceNo}
                </p>
                <p style={{ color: "#93c5fd" }} className="text-sm">
                  Issued: {bookedOn}
                </p>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="px-10 py-8">
            {/* Billed to and venue info */}
            <div className="flex justify-between gap-8 mb-10">
              <div>
                <h3
                  className="text-[10px] font-bold uppercase mb-2"
                  style={{ letterSpacing: "1.5px", color: "#94a3b8" }}
                >
                  Billed To
                </h3>
                <p className="text-[17px] font-bold text-slate-900">
                  {contactName}
                </p>
                <p className="text-sm text-slate-500 mt-0.5">{contactEmail}</p>
                <p className="text-sm text-slate-500">{contactPhone}</p>
              </div>
              <div className="text-right">
                <h3
                  className="text-[10px] font-bold uppercase mb-2"
                  style={{ letterSpacing: "1.5px", color: "#94a3b8" }}
                >
                  Venue Details
                </h3>
                <p className="text-[17px] font-bold text-slate-900">
                  {venueName}
                </p>
                <p className="text-sm text-slate-500 mt-0.5">{venueAddress}</p>
                <span
                  className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold"
                  style={{
                    background: sColor.bg,
                    color: sColor.text,
                    border: `1px solid ${sColor.border}`,
                  }}
                >
                  {status}
                </span>
              </div>
            </div>

            {/* Line items table */}
            <div
              className="rounded-xl overflow-hidden mb-10"
              style={{ border: "1px solid #e2e8f0" }}
            >
              <table className="w-full" style={{ borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f8fafc" }}>
                    <th
                      className="text-left px-6 py-3 font-bold"
                      style={{
                        fontSize: "10px",
                        letterSpacing: "1px",
                        textTransform: "uppercase",
                        color: "#64748b",
                        borderBottom: "2px solid #e2e8f0",
                      }}
                    >
                      Description
                    </th>
                    <th
                      className="text-left px-6 py-3 font-bold"
                      style={{
                        fontSize: "10px",
                        letterSpacing: "1px",
                        textTransform: "uppercase",
                        color: "#64748b",
                        borderBottom: "2px solid #e2e8f0",
                      }}
                    >
                      Details
                    </th>
                    <th
                      className="text-right px-6 py-3 font-bold"
                      style={{
                        fontSize: "10px",
                        letterSpacing: "1px",
                        textTransform: "uppercase",
                        color: "#64748b",
                        borderBottom: "2px solid #e2e8f0",
                      }}
                    >
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td className="px-6 py-4 text-slate-800 font-semibold text-[14px]">
                      Venue Booking
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-[14px]">
                      {venueName}
                    </td>
                    <td className="px-6 py-4 text-right text-slate-800 font-semibold text-[14px]">
                      {venuePrice != null
                        ? `NPR ${venuePrice.toLocaleString()}`
                        : "—"}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td className="px-6 py-4 text-slate-800 font-medium text-[14px]">
                      Event Date
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-[14px]">
                      {eventDate}
                    </td>
                    <td className="px-6 py-4"></td>
                  </tr>
                  <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td className="px-6 py-4 text-slate-800 font-medium text-[14px]">
                      Check-in / Check-out
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-[14px]">
                      {checkIn} – {checkOut}
                    </td>
                    <td className="px-6 py-4"></td>
                  </tr>
                  <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td className="px-6 py-4 text-slate-800 font-medium text-[14px]">
                      Number of Guests
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-[14px]">
                      {guests}
                    </td>
                    <td className="px-6 py-4"></td>
                  </tr>
                  {b.partyType && (
                    <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td className="px-6 py-4 text-slate-800 font-medium text-[14px]">
                        Party type
                      </td>
                      <td className="px-6 py-4 text-slate-600 text-[14px]">
                        {b.partyType}
                      </td>
                      <td className="px-6 py-4"></td>
                    </tr>
                  )}
                  {b.selectedMenu && (
                    <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td className="px-6 py-4 text-slate-800 font-semibold text-[14px]">
                        Food / Menu
                      </td>
                      <td className="px-6 py-4 text-slate-600 text-[14px]">
                        {b.selectedMenu}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-800 font-semibold text-[14px]">
                        {foodCost != null
                          ? `NPR ${foodCost.toLocaleString()}`
                          : "—"}
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr
                    style={{
                      background: "#f0fdf4",
                      borderTop: "2px solid #10B981",
                    }}
                  >
                    <td
                      colSpan="2"
                      className="px-6 py-5 font-extrabold text-slate-900"
                      style={{ fontSize: "17px" }}
                    >
                      Total Amount
                    </td>
                    <td
                      className="px-6 py-5 text-right font-extrabold"
                      style={{ fontSize: "17px", color: "#10B981" }}
                    >
                      NPR {totalAmount.toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Payment info */}
            <div
              className="rounded-xl px-6 py-4 mb-8"
              style={{ background: "#eff6ff", border: "1px solid #bfdbfe" }}
            >
              <p className="text-sm font-semibold" style={{ color: "#1e40af" }}>
                Payment Status:{" "}
                <span style={{ color: status === "Confirmed" || status === "Completed" ? "#065f46" : "#92400e" }}>
                  {status === "Confirmed" || status === "Completed"
                    ? "Paid"
                    : "Pending"}
                </span>
              </p>
              <p className="text-xs mt-1" style={{ color: "#64748b" }}>
                Booking ID: {String(b._id)}
              </p>
            </div>

            {/* Footer */}
            <div
              className="pt-6 text-center"
              style={{ borderTop: "1px solid #e2e8f0" }}
            >
              <p className="text-sm" style={{ color: "#64748b" }}>
                Thank you for choosing{" "}
                <span className="font-bold" style={{ color: "#1E40AF" }}>
                  Lumina
                </span>
                !
              </p>
              <p className="text-xs mt-1" style={{ color: "#94a3b8" }}>
                This is a computer-generated invoice and does not require a
                signature.
              </p>
              <p className="text-xs mt-0.5" style={{ color: "#94a3b8" }}>
                For queries, contact info@lumina.com | +977 015708624
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default InvoicePage;
