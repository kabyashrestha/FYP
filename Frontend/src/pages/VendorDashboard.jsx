import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  FaBuilding,
  FaPlus,
  FaEdit,
  FaTrash,
  FaHome,
  FaSignOutAlt,
  FaCalendarCheck,
} from "react-icons/fa";

const API_VENDOR = "http://127.0.0.1:3001/api/vendor";
const API_VENUES = "http://127.0.0.1:3001/api/venues";

const getToken = () => sessionStorage.getItem("token");

const VendorDashboard = () => {
  const [activeTab, setActiveTab] = useState("venues");
  const [venues, setVenues] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const IMAGE_SLOTS = 10;
  const [form, setForm] = useState({
    name: "",
    description: "",
    address: "",
    city: "",
    category: "",
    capacity: "",
    pricePerDay: "",
    imageUrls: Array(10).fill(""),
    amenitiesCsv: "",
    contactPhone: "",
    contactEmail: "",
    mapLink: "",
  });
  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem("user") || "{}");

  useEffect(() => {
    fetchVenues();
    fetchCategories();
  }, []);

  useEffect(() => {
    if (activeTab === "bookings") fetchBookings();
  }, [activeTab]);

  const fetchBookings = async () => {
    setLoadingBookings(true);
    try {
      const res = await fetch(`${API_VENDOR}/bookings`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) setBookings(await res.json());
      else setBookings([]);
    } catch (e) {
      console.error(e);
      setBookings([]);
    } finally {
      setLoadingBookings(false);
    }
  };

  const fetchVenues = async () => {
    try {
      const res = await fetch(`${API_VENDOR}/venues`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) setVenues(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_VENUES}/categories`);
      if (res.ok) {
        const data = await res.json();
        setCategories(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/login");
  };

  const openCreate = () => {
    setEditingVenue(null);
    setForm({
      name: "",
      description: "",
      address: "",
      city: "",
      category: "",
      capacity: "",
      pricePerDay: "",
      imageUrls: Array(10).fill(""),
      amenitiesCsv: "",
      contactPhone: "",
      contactEmail: "",
      mapLink: "",
    });
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (venue) => {
    setEditingVenue(venue);
    const existingImages = Array.isArray(venue.images) ? venue.images : [];
    const imageUrls = [...existingImages, ...Array(10).fill("")].slice(0, 10);
    setForm({
      name: venue.name || "",
      description: venue.description || "",
      address: venue.address || "",
      city: venue.city || "",
      category: venue.category?._id || venue.category || "",
      capacity: venue.capacity?.toString() || "",
      pricePerDay: venue.pricePerDay?.toString() || "",
      imageUrls,
      amenitiesCsv: Array.isArray(venue.amenities) ? venue.amenities.join(", ") : "",
      contactPhone: venue.contactPhone || "",
      contactEmail: venue.contactEmail || "",
      mapLink: venue.mapLink || "",
    });
    setFormError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingVenue(null);
    setFormError("");
  };

  const buildPayload = () => {
    const images = (form.imageUrls || [])
      .map((s) => (s && String(s).trim()) || "")
      .filter(Boolean);
    const amenities = form.amenitiesCsv
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      name: form.name.trim(),
      description: form.description.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      category: form.category || undefined,
      capacity: Number(form.capacity),
      pricePerDay: Number(form.pricePerDay),
      images,
      amenities,
      contactPhone: form.contactPhone.trim(),
      contactEmail: form.contactEmail.trim(),
      mapLink: form.mapLink?.trim() || "",
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!form.name?.trim() || !form.address?.trim() || !form.city?.trim() || !form.capacity || !form.pricePerDay) {
      setFormError("Name, address, city, capacity, and price per day are required.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = buildPayload();
      if (editingVenue) {
        const res = await fetch(`${API_VENDOR}/venues/${editingVenue._id}`, {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${getToken()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.message || "Failed to update venue");
      } else {
        const res = await fetch(`${API_VENDOR}/venues`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${getToken()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.message || "Failed to create venue");
      }
      closeForm();
      fetchVenues();
    } catch (err) {
      setFormError(err?.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (venueId) => {
    if (!confirm("Delete this venue? This cannot be undone.")) return;
    try {
      const res = await fetch(`${API_VENDOR}/venues/${venueId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Failed to delete");
      fetchVenues();
    } catch (err) {
      alert(err?.message || "Failed to delete venue.");
    }
  };

  const StatusBadge = ({ isApproved, isActive }) => (
    <div className="flex gap-2 flex-wrap">
      <span
        className={`px-2 py-1 rounded-lg text-xs font-semibold ${
          isApproved ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"
        }`}
      >
        {isApproved ? "Approved" : "Pending"}
      </span>
      <span
        className={`px-2 py-1 rounded-lg text-xs font-semibold ${
          isActive ? "bg-blue-500 text-white" : "bg-slate-500 text-white"
        }`}
      >
        {isActive ? "Active" : "Inactive"}
      </span>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <aside className="w-64 bg-gradient-to-b from-slate-900 to-slate-800 text-white fixed h-full shadow-xl">
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-10">
            <div className="w-11 h-11 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-xl">L</span>
            </div>
            <div>
              <span className="text-xl font-bold block">Lumina</span>
              <span className="text-xs text-slate-400">Vendor Panel</span>
            </div>
          </div>
        </div>
        <nav className="px-4 space-y-1">
          <button
            onClick={() => setActiveTab("venues")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === "venues" ? "bg-emerald-500/20 text-emerald-400" : "text-slate-400 hover:bg-slate-700/50 hover:text-white"
            }`}
          >
            <FaBuilding size={18} />
            <span>My Venues</span>
          </button>
          <button
            onClick={() => setActiveTab("bookings")}
            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === "bookings" ? "bg-emerald-500/20 text-emerald-400" : "text-slate-400 hover:bg-slate-700/50 hover:text-white"
            }`}
          >
            <FaCalendarCheck size={18} />
            <span>Bookings</span>
          </button>
        </nav>
        <div className="absolute bottom-0 w-full p-4 border-t border-slate-700">
          <div className="px-4 py-3 mb-2 bg-slate-700/30 rounded-xl">
            <p className="text-sm text-slate-400">Logged in as</p>
            <p className="font-semibold text-white truncate">{user.name || user.email}</p>
          </div>
          <Link
            to="/"
            className="w-full flex items-center space-x-3 px-4 py-3 text-slate-400 hover:bg-slate-700/50 hover:text-white rounded-xl transition-all mb-1"
          >
            <FaHome size={16} />
            <span>Back to Site</span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 text-red-400 hover:bg-red-500/20 hover:text-red-300 rounded-xl transition-all"
          >
            <FaSignOutAlt size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          {activeTab === "bookings" && (
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-slate-800">Bookings</h1>
              <p className="text-slate-500 mt-1">Bookings for your venues</p>
            </div>
          )}
          {activeTab === "bookings" ? (
            loadingBookings ? (
              <div className="flex justify-center py-16">
                <div className="w-10 h-10 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin" />
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                {bookings.length === 0 ? (
                  <div className="p-12 text-center text-slate-500">No bookings yet for your venues.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                          {["Venue", "Customer", "Event Date", "Guests", "Amount", "Status"].map((h) => (
                            <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-slate-600">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {bookings.map((b) => (
                          <tr key={b._id} className="hover:bg-slate-50">
                            <td className="px-6 py-4 font-medium text-slate-800">{b.venue?.name || "—"}</td>
                            <td className="px-6 py-4">
                              <p className="text-slate-800">{b.contactName}</p>
                              <p className="text-sm text-slate-500">{b.contactEmail || b.user?.email || "—"}</p>
                            </td>
                            <td className="px-6 py-4 text-slate-600">{new Date(b.eventDate).toLocaleDateString()}</td>
                            <td className="px-6 py-4 text-slate-600">{b.guestCount ?? "—"}</td>
                            <td className="px-6 py-4 font-bold text-emerald-600">Rs. {Number(b.totalAmount || 0).toLocaleString()}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${
                                b.status === "confirmed" ? "bg-emerald-100 text-emerald-700" :
                                b.status === "completed" ? "bg-blue-100 text-blue-700" :
                                b.status === "cancelled" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                              }`}>
                                {b.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )
          ) : (
          <>
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-800">My Venues</h1>
              <p className="text-slate-500 mt-1">Manage your venues. New venues require admin approval.</p>
            </div>
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-5 py-3 bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-colors font-semibold"
            >
              <FaPlus size={14} /> Add Venue
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="w-10 h-10 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin" />
            </div>
          ) : venues.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-12 text-center text-slate-500">
              You have no venues yet. Click &quot;Add Venue&quot; to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {venues.map((venue) => (
                <div
                  key={venue._id}
                  className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-xl transition-all duration-300"
                >
                  <div className="h-48 bg-gradient-to-br from-slate-700 to-slate-800 relative">
                    {venue.images?.[0] ? (
                      <img src={venue.images[0]} alt={venue.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white">
                        <FaBuilding size={48} />
                      </div>
                    )}
                    <div className="absolute top-3 right-3">
                      <StatusBadge isApproved={venue.isApproved} isActive={venue.isActive} />
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-slate-800 text-lg">{venue.name}</h3>
                    <p className="text-slate-500 text-sm">{venue.city}</p>
                    <div className="mt-3 flex items-center justify-between text-sm">
                      <span className="text-slate-600">Capacity: {venue.capacity}</span>
                      <span className="font-bold text-emerald-600">Rs. {venue.pricePerDay?.toLocaleString()}/day</span>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => openEdit(venue)}
                        className="flex-1 py-2 bg-blue-100 text-blue-600 rounded-xl text-sm font-semibold hover:bg-blue-200 flex items-center justify-center gap-1"
                      >
                        <FaEdit size={12} /> Edit
                      </button>
                      <button
                        onClick={() => handleDelete(venue._id)}
                        className="p-2 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-colors"
                        title="Delete"
                      >
                        <FaTrash size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          </>
          )}
        </div>
      </main>

      {/* Add/Edit Venue Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto py-8">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl shadow-2xl my-auto">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold text-slate-800">
                {editingVenue ? "Edit Venue" : "Add Venue"}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                className="px-3 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {formError}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Address *</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    rows="3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Capacity *</label>
                  <input
                    type="number"
                    min="1"
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Price/Day (Rs.) *</label>
                  <input
                    type="number"
                    min="0"
                    value={form.pricePerDay}
                    onChange={(e) => setForm({ ...form, pricePerDay: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">More photos (up to 10 image URLs)</label>
                  <div className="space-y-2">
                    {(form.imageUrls || Array(10).fill("")).slice(0, IMAGE_SLOTS).map((url, i) => (
                      <input
                        key={i}
                        type="text"
                        value={url}
                        onChange={(e) => {
                          const next = [...(form.imageUrls || Array(10).fill(""))];
                          next[i] = e.target.value;
                          setForm({ ...form, imageUrls: next });
                        }}
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none text-sm"
                        placeholder={`Photo ${i + 1} (image URL)`}
                      />
                    ))}
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amenities (comma-separated)</label>
                  <input
                    value={form.amenitiesCsv}
                    onChange={(e) => setForm({ ...form, amenitiesCsv: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    placeholder="Parking, WiFi, Catering"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact phone</label>
                  <input
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact email</label>
                  <input
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Map link (Google Maps)</label>
                  <input
                    type="text"
                    value={form.mapLink}
                    onChange={(e) => setForm({ ...form, mapLink: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    placeholder="Paste Google Maps link or embed URL (Share → Embed a map)"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  className="flex-1 py-3 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 bg-slate-800 text-white rounded-xl hover:bg-slate-700 font-semibold disabled:opacity-60"
                >
                  {submitting ? "Saving…" : editingVenue ? "Update Venue" : "Create Venue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorDashboard;
