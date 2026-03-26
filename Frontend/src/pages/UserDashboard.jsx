import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FaCalendarCheck,
  FaMapMarkerAlt,
  FaClock,
  FaUsers,
  FaTimes,
  FaSignOutAlt,
  FaHome,
  FaFileInvoiceDollar,
} from "react-icons/fa";

const API_BASE = "/api/bookings";
const API_FALLBACK = "http://127.0.0.1:3001/api/bookings";

const getToken = () => sessionStorage.getItem("token");

const statusColors = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  confirmed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  completed: "bg-slate-100 text-slate-700 border-slate-200",
  cancelled: "bg-rose-100 text-rose-800 border-rose-200",
};

const UserDashboard = () => {
  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem("user") || "{}");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelModal, setCancelModal] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchBookings = async () => {
    setLoading(true);
    const token = getToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    try {
      let res = await fetch(`${API_BASE}/my`, { headers });
      if (!res.ok) {
        res = await fetch(`${API_FALLBACK}/my`, { headers });
      }
      if (res.ok) {
        const data = await res.json();
        setBookings(Array.isArray(data) ? data : []);
      } else {
        setBookings([]);
      }
    } catch (e) {
      console.error(e);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!getToken()) {
      navigate("/login", { replace: true });
      return;
    }
    fetchBookings();
  }, [navigate]);

  const handleCancelClick = (booking) => {
    setCancelModal(booking);
  };

  const handleCloseModal = () => {
    if (!cancelling) setCancelModal(null);
  };

  const handleConfirmCancel = async () => {
    if (!cancelModal) return;
    setCancelling(true);
    try {
      let res = await fetch(`${API_BASE}/${cancelModal._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.status === 404 || res.status === 502) {
        res = await fetch(`${API_FALLBACK}/${cancelModal._id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${getToken()}` },
        });
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setBookings((prev) => prev.filter((b) => b._id !== cancelModal._id));
        setCancelModal(null);
      } else {
        alert(data.message || "Failed to cancel reservation.");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to cancel reservation. Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/login");
  };

  const formatDate = (d) => {
    if (!d) return "—";
    const date = new Date(d);
    return isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex items-center gap-2 text-slate-600 hover:text-[#1E40AF] transition-colors"
            >
              <FaHome className="text-xl" />
              <span className="font-semibold">Back to site</span>
            </Link>
            <span className="text-slate-300">|</span>
            <h1 className="text-xl font-bold text-slate-800">My Bookings</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-slate-600 font-medium">{user?.name || user?.email || "User"}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium transition-colors"
            >
              <FaSignOutAlt /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="w-12 h-12 border-4 border-[#1E40AF] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
            <FaCalendarCheck className="mx-auto text-5xl text-slate-300 mb-4" />
            <h2 className="text-xl font-semibold text-slate-700 mb-2">No bookings yet</h2>
            <p className="text-slate-500 mb-6">Bookings you make while logged in will appear here.</p>
            <Link
              to="/venue"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white font-semibold hover:from-[#1E3A8A] hover:to-[#059669] transition-all"
            >
              Browse Venues
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-slate-600 font-medium">You have {bookings.length} booking{bookings.length !== 1 ? "s" : ""}.</p>
            {bookings.map((booking) => (
              <div
                key={booking._id}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="p-6 flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h2 className="text-lg font-bold text-slate-800">
                        {booking.venue?.name || "Venue"}
                      </h2>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColors[booking.status] || statusColors.pending}`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    {booking.venue?.address || booking.venue?.city ? (
                      <p className="flex items-center gap-1.5 text-slate-500 text-sm mb-1">
                        <FaMapMarkerAlt className="text-[#10B981] shrink-0" />
                        {[booking.venue?.address, booking.venue?.city].filter(Boolean).join(", ") || "—"}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-4 mt-2 text-sm text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <FaCalendarCheck className="text-[#1E40AF]" />
                        {formatDate(booking.eventDate)}
                      </span>
                      {(booking.checkInTime || booking.checkOutTime) && (
                        <span className="flex items-center gap-1.5">
                          <FaClock className="text-[#10B981]" />
                          {booking.checkInTime || "—"} – {booking.checkOutTime || "—"}
                        </span>
                      )}
                      {booking.guestCount != null && (
                        <span className="flex items-center gap-1.5">
                          <FaUsers className="text-slate-500" />
                          {booking.guestCount} guest{booking.guestCount !== 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                    {booking.selectedMenu && (
                      <p className="text-sm text-slate-500 mt-1">Menu: {booking.selectedMenu}</p>
                    )}
                    <p className="text-lg font-bold text-[#10B981] mt-2">
                      NPR {Number(booking.totalAmount || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => navigate("/invoice", { state: { booking } })}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-[#1E40AF]/20 text-[#1E40AF] hover:bg-blue-50 font-semibold transition-colors"
                    >
                      <FaFileInvoiceDollar /> View Invoice
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancelClick(booking)}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold transition-colors"
                    >
                      <FaTimes /> Cancel reservation
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Cancel confirmation modal */}
      {cancelModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={handleCloseModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="cancel-modal-title" className="text-xl font-bold text-slate-800 mb-4">
              Cancel reservation?
            </h2>
            <div className="space-y-3 mb-6 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <p className="font-semibold text-slate-800">{cancelModal.venue?.name || "Venue"}</p>
              <p className="text-sm text-slate-600">
                Date: {formatDate(cancelModal.eventDate)}
                {cancelModal.checkInTime || cancelModal.checkOutTime
                  ? ` · ${cancelModal.checkInTime || "—"} – ${cancelModal.checkOutTime || "—"}`
                  : ""}
              </p>
              <p className="text-sm">
                <span className="text-slate-500">Status: </span>
                <span className={`font-semibold ${cancelModal.status === "pending" ? "text-amber-600" : cancelModal.status === "confirmed" ? "text-emerald-600" : "text-slate-600"}`}>
                  {cancelModal.status}
                </span>
              </p>
              <p className="text-sm text-slate-600">
                Amount: NPR {Number(cancelModal.totalAmount || 0).toLocaleString()}
              </p>
            </div>
            <p className="text-slate-600 text-sm mb-6">
              This will permanently remove this booking. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={cancelling}
                className="flex-1 py-3 rounded-xl border-2 border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-50"
              >
                Keep reservation
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={cancelling}
                className="flex-1 py-3 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {cancelling ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Cancelling…
                  </>
                ) : (
                  "Yes, cancel reservation"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
