import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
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
import { PARTY_TYPE_OPTIONS } from "../lib/partyTypes";

const API_VENDOR = "http://127.0.0.1:3001/api/vendor";
const API_VENUES = "http://127.0.0.1:3001/api/venues";
const API_CHAT = "http://127.0.0.1:3001/api/chat";
/** Mouse wheel on a focused number input changes the value in most browsers; blur so scrolling does not alter prices. */
const blurNumberInputOnWheel = (e) => {
  e.currentTarget.blur();
};

const ROOM_TYPE_FIELDS = [
  { key: "single", label: "Single", hint: "Best for 1 guest" },
  { key: "double", label: "Double", hint: "Best for 2 guests" },
  { key: "twin", label: "Twin", hint: "2 separate beds" },
  { key: "triple", label: "Triple", hint: "Best for 3 guests" },
  { key: "deluxe", label: "Deluxe", hint: "Extra space + premium services" },
  { key: "executive", label: "Executive", hint: "Large room + executive facilities" },
  { key: "suite", label: "Suites", hint: "Most spacious + premium experience" },
];

const getToken = () => sessionStorage.getItem("token");

/** Stable string for <select> value and API body (avoids ObjectId objects breaking JSON.stringify). */
function normalizeCategoryId(raw) {
  if (raw == null || raw === "") return "";
  if (typeof raw === "object") {
    if (raw.$oid && typeof raw.$oid === "string") return raw.$oid.trim();
    if (raw._id != null) return String(raw._id).trim();
    return "";
  }
  return String(raw).trim();
}

/** True when the selected category is banquet-style (name starts with "Banquet", case-insensitive). */
function categoryIsBanquet(categoryList, categoryId) {
  const id = normalizeCategoryId(categoryId);
  if (!id || !Array.isArray(categoryList)) return false;
  const cat = categoryList.find((c) => String(c._id) === id);
  if (!cat?.name) return false;
  return /^banquet/i.test(String(cat.name).trim());
}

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
  const [imageLoadErrors, setImageLoadErrors] = useState({});
  const IMAGE_SLOTS = 10;
  const [form, setForm] = useState({
    name: "",
    description: "",
    address: "",
    city: "",
    category: "",
    capacity: "",
    pricePerDay: "",
    roomPricing: {
      single: "",
      double: "",
      twin: "",
      triple: "",
      deluxe: "",
      executive: "",
      suite: "",
    },
    imageUrls: Array(10).fill(""),
    panoramaImage: "",
    amenitiesCsv: "",
    contactPhone: "",
    contactEmail: "",
    mapLink: "",
    menuItems: [],
    menuNameInput: "",
    menuPriceInput: "",
    partyTypes: [],
  });
  const navigate = useNavigate();
  const user = JSON.parse(sessionStorage.getItem("user") || "{}");
  const formRef = useRef(form);
  useLayoutEffect(() => {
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
        cache: "no-store",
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
      roomPricing: {
        single: "",
        double: "",
        twin: "",
        triple: "",
        deluxe: "",
        executive: "",
        suite: "",
      },
      imageUrls: Array(10).fill(""),
      panoramaImage: "",
      amenitiesCsv: "",
      contactPhone: "",
      contactEmail: "",
      mapLink: "",
      menuItems: [],
      menuNameInput: "",
      menuPriceInput: "",
      partyTypes: [],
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
      category: normalizeCategoryId(
        venue.category && typeof venue.category === "object" && venue.category._id != null
          ? venue.category._id
          : venue.category
      ),
      capacity: venue.capacity?.toString() || "",
      pricePerDay: venue.pricePerDay?.toString() || "",
      roomPricing: {
        single: venue.roomPricing?.single?.toString?.() || "",
        double: venue.roomPricing?.double?.toString?.() || "",
        twin: venue.roomPricing?.twin?.toString?.() || "",
        triple: venue.roomPricing?.triple?.toString?.() || "",
        deluxe: venue.roomPricing?.deluxe?.toString?.() || "",
        executive: venue.roomPricing?.executive?.toString?.() || "",
        suite: venue.roomPricing?.suite?.toString?.() || "",
      },
      imageUrls,
      panoramaImage: typeof venue.panoramaImage === "string" ? venue.panoramaImage : "",
      amenitiesCsv: Array.isArray(venue.amenities) ? venue.amenities.join(", ") : "",
      contactPhone: venue.contactPhone || "",
      contactEmail: venue.contactEmail || "",
      mapLink: venue.mapLink || "",
      menuItems: Array.isArray(venue.menu) && venue.menu.length ? venue.menu.map((m) => ({ menuName: m.menuName || "", menuPrice: Number(m.menuPrice) || 0 })) : [],
      menuNameInput: "",
      menuPriceInput: "",
      partyTypes: Array.isArray(venue.partyTypes)
        ? venue.partyTypes.filter((p) => PARTY_TYPE_OPTIONS.some((o) => o.value === p))
        : [],
    });
    setFormError("");
    setShowForm(true);
  };

  const toggleFormPartyType = (value) => {
    setForm((prev) => {
      const cur = prev.partyTypes || [];
      const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
      return { ...prev, partyTypes: next };
    });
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

    const zeroRoomPricing = ROOM_TYPE_FIELDS.reduce((acc, room) => {
      acc[room.key] = 0;
      return acc;
    }, {});

    // Put partyTypes and menu before images so large base64 payloads never risk losing trailing JSON fields if limits/proxies misbehave.
    const partyTypes = Array.isArray(f.partyTypes) ? [...f.partyTypes] : [];
    const isBanquet = categoryIsBanquet(categories, f.category);

    if (isBanquet) {
      const dayPrice = Math.max(0, Number(f.pricePerDay) || 0);
      return {
        partyTypes,
        menu,
        name: (f.name || "").trim(),
        description: (f.description || "").trim(),
        address: (f.address || "").trim(),
        city: (f.city || "").trim(),
        category: normalizeCategoryId(f.category) || undefined,
        capacity: Number(f.capacity),
        pricePerDay: dayPrice,
        roomPricing: zeroRoomPricing,
        amenities,
        contactPhone: (f.contactPhone || "").trim(),
        contactEmail: (f.contactEmail || "").trim(),
        mapLink: (f.mapLink || "").trim(),
        images,
        panoramaImage: (f.panoramaImage || "").trim(),
      };
    }

    const roomPricing = ROOM_TYPE_FIELDS.reduce((acc, room) => {
      acc[room.key] = Math.max(0, Number(f.roomPricing?.[room.key]) || 0);
      return acc;
    }, {});
    const roomPrices = Object.values(roomPricing).filter((p) => p > 0);
    const normalizedBasePrice = Math.max(0, Number(f.pricePerDay) || 0);
    const fallbackRoomPrice = roomPrices.length > 0 ? Math.min(...roomPrices) : 0;

    return {
      partyTypes,
      menu,
      name: (f.name || "").trim(),
      description: (f.description || "").trim(),
      address: (f.address || "").trim(),
      city: (f.city || "").trim(),
      category: normalizeCategoryId(f.category) || undefined,
      capacity: Number(f.capacity),
      pricePerDay: fallbackRoomPrice || normalizedBasePrice,
      roomPricing,
      amenities,
      contactPhone: (f.contactPhone || "").trim(),
      contactEmail: (f.contactEmail || "").trim(),
      mapLink: (f.mapLink || "").trim(),
      images,
      panoramaImage: (f.panoramaImage || "").trim(),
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

  /** Equirectangular 360° photos are large; cap longest edge to reduce JSON payload while keeping look-around quality. */
  const compressPanoramaFile = async (file) => {
    const originalDataUrl = await readFileAsDataURL(file);
    try {
      const img = new Image();
      img.src = originalDataUrl;
      await new Promise((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to decode image"));
      });
      const maxDim = 4096;
      const w = img.naturalWidth || 1;
      const h = img.naturalHeight || 1;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      if (scale >= 1) return originalDataUrl;
      const targetW = Math.max(1, Math.round(w * scale));
      const targetH = Math.max(1, Math.round(h * scale));
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context not available");
      ctx.drawImage(img, 0, 0, targetW, targetH);
      return canvas.toDataURL("image/jpeg", 0.85);
    } catch {
      return originalDataUrl;
    }
  };

  const handlePanoramaFile = async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    const allowed = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
    if (!allowed.has((file.type || "").toLowerCase())) {
      setFormError("360° image must be JPEG, PNG, or WebP.");
      e.target.value = "";
      return;
    }
    const maxBytes = 15 * 1024 * 1024;
    if (file.size > maxBytes) {
      setFormError("360° image must be 15MB or smaller.");
      e.target.value = "";
      return;
    }
    try {
      setFormError("");
      const dataUrl = await compressPanoramaFile(file);
      setForm((prev) => ({ ...prev, panoramaImage: dataUrl }));
    } catch (err) {
      setFormError(err?.message || "Failed to read 360° image.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    // Use live `form` state (not only formRef) so partyTypes and other fields match what the user just set
    const currentForm = form;
    const isBanquet = categoryIsBanquet(categories, currentForm.category);
    const hasBanquetDayPrice = Number(currentForm.pricePerDay) > 0;
    const hasAnyRoomPrice = ROOM_TYPE_FIELDS.some((room) => Number(currentForm.roomPricing?.[room.key]) > 0);
    const pricingOk = isBanquet ? hasBanquetDayPrice : hasAnyRoomPrice;
    if (!currentForm.name?.trim() || !currentForm.address?.trim() || !currentForm.city?.trim() || !currentForm.capacity || !pricingOk) {
      setFormError(
        isBanquet
          ? "Name, address, city, capacity, and price per day are required for Banquet venues."
          : "Name, address, city, capacity, and at least one room type price are required."
      );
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
      payload.partyTypes = Array.isArray(currentForm.partyTypes) ? [...currentForm.partyTypes] : [];
      const categoryIdStr = normalizeCategoryId(currentForm.category);
      if (categoryIdStr) payload.category = categoryIdStr;

      if (editingVenue) {
        const venueId = String(editingVenue._id ?? "");
        const res = await fetch(`${API_VENDOR}/venues/${venueId}`, {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${getToken()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.message || "Failed to update venue");
        if (data.venue) {
          setVenues((prev) =>
            prev.map((v) => (String(v._id) === String(data.venue._id) ? data.venue : v))
          );
        }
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
      await fetchVenues();
      closeForm();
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
    <div className="rounded-xl bg-white/95 border border-slate-300 px-2 py-2 shadow-lg space-y-1.5 min-w-[132px]">
      <div
        className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold ${
          isApproved
            ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
            : "bg-amber-100 text-amber-800 border border-amber-300"
        }`}
      >
        <span className={`w-2 h-2 rounded-full ${isApproved ? "bg-emerald-600" : "bg-amber-600"}`} />
        Status: {isApproved ? "Approved" : "Pending"}
      </div>
      <div
        className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold ${
          isActive
            ? "bg-blue-100 text-blue-800 border border-blue-300"
            : "bg-slate-100 text-slate-800 border border-slate-300"
        }`}
      >
        <span className={`w-2 h-2 rounded-full ${isActive ? "bg-blue-600" : "bg-slate-600"}`} />
        Visibility: {isActive ? "Active" : "Inactive"}
      </div>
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
                          {["Venue", "Customer", "Event Date", "Guests", "Party", "Amount", "Status"].map((h) => (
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
                            <td className="px-6 py-4 text-slate-600 max-w-[140px]">{b.partyType || "—"}</td>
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
                    {(() => {
                      const coverImage = Array.isArray(venue.images)
                        ? venue.images.find((img) => typeof img === "string" && img.trim().length > 0)
                        : "";
                      const hasImage = Boolean(coverImage) && !imageLoadErrors[venue._id];
                      return hasImage ? (
                        <img
                          src={coverImage}
                          alt={venue.name}
                          className="w-full h-full object-cover"
                          onError={() =>
                            setImageLoadErrors((prev) => ({ ...prev, [venue._id]: true }))
                          }
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-white/90">
                          <FaBuilding size={44} />
                          <span className="mt-2 text-xs font-medium tracking-wide uppercase">
                            No image available
                          </span>
                        </div>
                      );
                    })()}
                    <div className="absolute top-3 right-3 z-10">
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
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Address *</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    rows="3"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={normalizeCategoryId(form.category)}
                    onChange={(e) =>
                      setForm((prev) => {
                        const nextCat = e.target.value;
                        const nextIsBanquet = categoryIsBanquet(categories, nextCat);
                        const prevIsBanquet = categoryIsBanquet(categories, prev.category);
                        if (nextIsBanquet && !prevIsBanquet) {
                          return {
                            ...prev,
                            category: nextCat,
                            roomPricing: ROOM_TYPE_FIELDS.reduce((acc, room) => {
                              acc[room.key] = "";
                              return acc;
                            }, {}),
                          };
                        }
                        if (!nextIsBanquet && prevIsBanquet) {
                          return { ...prev, category: nextCat, pricePerDay: "" };
                        }
                        return { ...prev, category: nextCat };
                      })
                    }
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={String(c._id)} value={String(c._id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {categoryIsBanquet(categories, form.category) && (
                    <p className="text-xs text-slate-500 mt-1">Banquet venues use one price per day instead of room-type rates.</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Capacity *</label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.capacity}
                    onChange={(e) => setForm((prev) => ({ ...prev, capacity: e.target.value }))}
                    onWheel={blurNumberInputOnWheel}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                {categoryIsBanquet(categories, form.category) ? (
                  <div className="md:col-span-2 border border-slate-200 rounded-xl p-4 bg-slate-50">
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Price per day (Rs.) *</label>
                    <p className="text-xs text-slate-500 mb-3">
                      Standard daily rate for this banquet venue. Booking pages use this rate for all room-type options.
                    </p>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={form.pricePerDay ?? ""}
                      onChange={(e) => setForm((prev) => ({ ...prev, pricePerDay: e.target.value }))}
                      onWheel={blurNumberInputOnWheel}
                      className="w-full max-w-xs px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                      placeholder="e.g. 50000"
                      required
                    />
                  </div>
                ) : (
                  <div className="md:col-span-2 border border-slate-200 rounded-xl p-4 bg-slate-50">
                    <div className="mb-3">
                      <label className="block text-sm font-semibold text-slate-700">Room type pricing</label>
                      <p className="text-xs text-slate-500 mt-1">
                        Set prices for Single, Double, Twin, Triple, Deluxe, Executive, and Suites.
                        Single/Double/Twin/Triple are guest-based room types, while Deluxe/Executive/Suites are premium options.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {ROOM_TYPE_FIELDS.map((room) => (
                        <div key={room.key}>
                          <label className="block text-sm font-medium text-slate-700 mb-1">
                            {room.label} (Rs.)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            value={form.roomPricing?.[room.key] ?? ""}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                roomPricing: {
                                  ...(prev.roomPricing || {}),
                                  [room.key]: e.target.value,
                                },
                              }))
                            }
                            onWheel={blurNumberInputOnWheel}
                            className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                            placeholder={room.hint}
                          />
                          <p className="text-[11px] text-slate-500 mt-1">{room.hint}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
                          const v = e.target.value;
                          setForm((prev) => {
                            const next = [...(prev.imageUrls || Array(10).fill(""))];
                            next[i] = v;
                            return { ...prev, imageUrls: next };
                          });
                        }}
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none text-sm"
                        placeholder={`Photo ${i + 1} (image URL)`}
                      />
                    ))}
                  </div>
                </div>
                <div className="md:col-span-2 border border-slate-200 rounded-xl p-4 bg-slate-50/80">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    360° panoramic view (optional)
                  </label>
                  <p className="text-xs text-slate-500 mb-3">
                    Upload an equirectangular (2:1) photo or paste a direct image URL. Guests can look around on the venue page.
                  </p>
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handlePanoramaFile}
                    className="w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:font-medium hover:file:bg-slate-200"
                  />
                  <input
                    type="text"
                    value={/^https?:\/\//i.test(form.panoramaImage || "") ? form.panoramaImage : ""}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, panoramaImage: e.target.value }))
                    }
                    className="w-full mt-3 px-4 py-2 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none text-sm"
                    placeholder="Or paste image URL (https://…)"
                  />
                  {form.panoramaImage &&
                    (form.panoramaImage.startsWith("data:image") || /^https?:\/\//i.test(form.panoramaImage)) && (
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <div className="h-16 w-32 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                          <img
                            src={form.panoramaImage}
                            alt="360 preview"
                            className="w-full h-full object-cover"
                            onError={(ev) => {
                              ev.currentTarget.style.display = "none";
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, panoramaImage: "" }))}
                          className="text-sm font-medium text-red-600 hover:text-red-700"
                        >
                          Remove 360° image
                        </button>
                      </div>
                    )}
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amenities (comma-separated)</label>
                  <input
                    value={form.amenitiesCsv}
                    onChange={(e) => setForm((prev) => ({ ...prev, amenitiesCsv: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    placeholder="Parking, WiFi, Catering"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact phone</label>
                  <input
                    value={form.contactPhone}
                    onChange={(e) => setForm((prev) => ({ ...prev, contactPhone: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact email</label>
                  <input
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) => setForm((prev) => ({ ...prev, contactEmail: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Map link (Google Maps)</label>
                  <input
                    type="text"
                    value={form.mapLink}
                    onChange={(e) => setForm((prev) => ({ ...prev, mapLink: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    placeholder="Paste Google Maps link or embed URL (Share → Embed a map)"
                  />
                </div>
                <fieldset className="md:col-span-2 border-t border-slate-200 pt-4 border-0 min-w-0">
                  <legend className="block text-sm font-semibold text-slate-700 mb-2 px-0">Party / event types offered</legend>
                  <p className="text-xs text-slate-500 mb-3">Select which kinds of events this venue can host. Customers pick one when booking (below food packages on the venue page).</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {PARTY_TYPE_OPTIONS.map((opt) => {
                      const checked = (form.partyTypes || []).includes(opt.value);
                      return (
                        <label
                          key={opt.value}
                          className={`inline-flex items-center gap-2 cursor-pointer select-none rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                            checked
                              ? "border-slate-800 bg-slate-800 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleFormPartyType(opt.value)}
                            className="h-4 w-4 rounded border-slate-300 text-slate-800 focus:ring-slate-500"
                          />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <div className="md:col-span-2 border-t border-slate-200 pt-4">
                  <label className="block text-sm font-medium text-slate-700 mb-2">🍽 Add Food Menu</label>
                  <div className="flex gap-2 flex-wrap items-end">
                    <input
                      type="text"
                      value={form.menuNameInput || ""}
                      onChange={(e) => setForm((prev) => ({ ...prev, menuNameInput: e.target.value }))}
                      className="flex-1 min-w-[140px] px-4 py-2 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                      placeholder="Menu name (e.g. Buffet Package)"
                    />
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={form.menuPriceInput ?? ""}
                      onChange={(e) => setForm((prev) => ({ ...prev, menuPriceInput: e.target.value }))}
                      onWheel={blurNumberInputOnWheel}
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
