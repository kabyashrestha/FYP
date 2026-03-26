import React, { useState, useEffect, useRef } from "react";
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
const API_CHAT = "http://127.0.0.1:3001/api/chat";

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
    menuItems: [],
    menuNameInput: "",
    menuPriceInput: "",
  });
  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem("user") || "{}");
  const formRef = useRef(form);
  useEffect(() => {
    formRef.current = form;
  }, [form]);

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
      menuItems: [],
      menuNameInput: "",
      menuPriceInput: "",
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
      menuItems: Array.isArray(venue.menu) && venue.menu.length ? venue.menu.map((m) => ({ menuName: m.menuName || "", menuPrice: Number(m.menuPrice) || 0 })) : [],
      menuNameInput: "",
      menuPriceInput: "",
    });
    setFormError("");
    setShowForm(true);
  };

  const addMenuItem = () => {
    setForm((prev) => {
      const name = (prev.menuNameInput || "").trim();
      const price = Math.max(0, Number(prev.menuPriceInput) || 0);
      if (!name) return prev;
      return {
        ...prev,
        menuItems: [...(prev.menuItems || []), { menuName: name, menuPrice: price }],
        menuNameInput: "",
        menuPriceInput: "",
      };
    });
  };

  const removeMenuItem = (index) => {
    setForm((prev) => ({
      ...prev,
      menuItems: (prev.menuItems || []).filter((_, i) => i !== index),
    }));
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingVenue(null);
    setFormError("");
  };

  const buildPayload = (formState) => {
    const f = formState ?? formRef.current ?? form;
    const images = (f.imageUrls || [])
      .map((s) => (s && String(s).trim()) || "")
      .filter(Boolean);
    const amenities = (f.amenitiesCsv || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const menuItems = f.menuItems || [];
    const menu = menuItems
      .map((m) => ({ menuName: (m.menuName || "").trim(), menuPrice: Math.max(0, Number(m.menuPrice) || 0) }))
      .filter((m) => m.menuName.length > 0);
    return {
      name: (f.name || "").trim(),
      description: (f.description || "").trim(),
      address: (f.address || "").trim(),
      city: (f.city || "").trim(),
      category: f.category || undefined,
      capacity: Number(f.capacity),
      pricePerDay: Number(f.pricePerDay),
      images,
      amenities,
      contactPhone: (f.contactPhone || "").trim(),
      contactEmail: (f.contactEmail || "").trim(),
      mapLink: (f.mapLink || "").trim(),
      menu,
    };
  };

  const readFileAsDataURL = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });

  const compressImageFile = async (file) => {
    const originalDataUrl = await readFileAsDataURL(file);
    try {
      const img = new Image();
      img.src = originalDataUrl;
      await new Promise((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to decode image"));
      });

      const maxDim = 700;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const targetW = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      const targetH = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context not available");

      ctx.drawImage(img, 0, 0, targetW, targetH);
      return canvas.toDataURL("image/jpeg", 0.7);
    } catch {
      return originalDataUrl;
    }
  };

  const handlePhotoFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const allowed = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
    const validFiles = files.filter((f) => allowed.has((f.type || "").toLowerCase()));
    if (validFiles.length === 0) {
      setFormError("Please select JPEG, JPG, PNG, or WebP images.");
      e.target.value = "";
      return;
    }

    const tooLarge = validFiles.find((f) => f.size > 5 * 1024 * 1024);
    if (tooLarge) {
      setFormError("Each uploaded image must be under 5MB.");
      e.target.value = "";
      return;
    }

    try {
      setFormError("");
      const dataUrls = await Promise.all(
        validFiles.slice(0, IMAGE_SLOTS).map((f) => compressImageFile(f))
      );
      setForm((prev) => {
        const next = [...(prev.imageUrls || Array(IMAGE_SLOTS).fill(""))].slice(0, IMAGE_SLOTS);
        let slot = 0;
        for (const url of dataUrls) {
          while (slot < next.length && next[slot]) slot++;
          if (slot >= next.length) break;
          next[slot] = url;
          slot++;
        }
        return { ...prev, imageUrls: next };
      });
    } catch (err) {
      setFormError(err?.message || "Failed to process uploaded photos.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const currentForm = formRef.current;
    if (!currentForm.name?.trim() || !currentForm.address?.trim() || !currentForm.city?.trim() || !currentForm.capacity || !currentForm.pricePerDay) {
      setFormError("Name, address, city, capacity, and price per day are required.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = buildPayload(currentForm);
      // Always send menu array so backend can persist it to DB
      const menuItems = (currentForm.menuItems || [])
        .map((m) => ({ menuName: (m.menuName || "").trim(), menuPrice: Math.max(0, Number(m.menuPrice) || 0) }))
        .filter((m) => (m.menuName || "").length > 0);
      payload.menu = menuItems;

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
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    More photos (up to 10): upload files or paste image URLs
                  </label>
                  <div className="mb-3">
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      multiple
                      onChange={handlePhotoFiles}
                      className="w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-medium hover:file:bg-slate-200"
                    />
                    <p className="mt-1 text-xs text-slate-500">
                      You can upload images from device, and also paste external image URLs below.
                    </p>
                  </div>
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
                <div className="md:col-span-2 border-t border-slate-200 pt-4">
                  <label className="block text-sm font-medium text-slate-700 mb-2">🍽 Add Food Menu</label>
                  <div className="flex gap-2 flex-wrap items-end">
                    <input
                      type="text"
                      value={form.menuNameInput || ""}
                      onChange={(e) => setForm({ ...form, menuNameInput: e.target.value })}
                      className="flex-1 min-w-[140px] px-4 py-2 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                      placeholder="Menu name (e.g. Buffet Package)"
                    />
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={form.menuPriceInput ?? ""}
                      onChange={(e) => setForm({ ...form, menuPriceInput: e.target.value })}
                      className="w-28 px-4 py-2 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                      placeholder="Price"
                    />
                    <button
                      type="button"
                      onClick={addMenuItem}
                      className="px-4 py-2 bg-slate-700 text-white rounded-xl hover:bg-slate-600 font-medium text-sm"
                    >
                      Add Menu
                    </button>
                  </div>
                  {(form.menuItems || []).length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {form.menuItems.map((item, index) => (
                        <li key={index} className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-lg">
                          <span className="font-medium text-slate-800">{item.menuName}</span>
                          <span className="text-slate-600">NPR {Number(item.menuPrice).toLocaleString()}</span>
                          <button type="button" onClick={() => removeMenuItem(index)} className="text-red-600 hover:text-red-700 text-sm font-medium">
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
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
