import React, { useState, useEffect, useId, useMemo } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { FaRegClock, FaUsers, FaMapMarkerAlt, FaStar, FaWifi, FaParking, FaUtensils } from "react-icons/fa";
import { partyTypesForVenue } from "../lib/partyTypes";

const API_BASE = "/api/venues";
const API_FALLBACK = "http://127.0.0.1:3001/api/venues";
const FALLBACK_IMAGE = "/lumina-logo.png";
const BACKEND_BASE = "http://127.0.0.1:3001";
const ROOM_TYPES = [
  { key: "single", label: "Single", description: "For 1 guest" },
  { key: "double", label: "Double", description: "For 2 guests" },
  { key: "twin", label: "Twin", description: "Two separate beds for 2 guests" },
  { key: "triple", label: "Triple", description: "For up to 3 guests" },
  { key: "deluxe", label: "Deluxe", description: "Extra space and premium services" },
  { key: "executive", label: "Executive", description: "Premium room with executive comfort" },
  { key: "suite", label: "Suites", description: "Most spacious and premium option" },
];

function getDefaultRoomTypeByGuests(guestCount) {
  const g = Math.max(1, Number(guestCount) || 1);
  if (g <= 1) return "single";
  if (g === 2) return "double";
  if (g === 3) return "triple";
  return "suite";
}

/** Category chosen as Banquet in vendor form (name starts with "Banquet", any case). */
function isBanquetVenueCategory(venue) {
  if (!venue?.category || typeof venue.category !== "object") return false;
  const name = venue.category.name;
  if (name == null || String(name).trim() === "") return false;
  return /^banquet/i.test(String(name).trim());
}

/**
 * Banquet venues only store pricePerDay and zero (or missing) room-type rates.
 * Hide the room dropdown in that case even if category.name is missing or not yet "Banquet" in the API.
 */
function isFlatDailyRateVenue(venue, pricedRoomTypesLength) {
  const day = Number(venue?.pricePerDay) || 0;
  return pricedRoomTypesLength === 0 && day > 0;
}

function resolveVenueImage(imageValue) {
  const raw = typeof imageValue === "string" ? imageValue.trim() : "";
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^data:image\//i.test(raw)) return raw;
  if (raw.startsWith("/uploads/")) return `${BACKEND_BASE}${raw}`;
  if (raw.startsWith("uploads/")) return `${BACKEND_BASE}/${raw}`;
  return raw;
}

let pannellumLoadPromise = null;
function ensurePannellumLoaded() {
  if (typeof window !== "undefined" && window.pannellum?.viewer) return Promise.resolve();
  if (typeof document === "undefined") return Promise.reject(new Error("no document"));
  if (pannellumLoadPromise) return pannellumLoadPromise;
  pannellumLoadPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[href*="pannellum"][rel="stylesheet"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css";
      document.head.appendChild(link);
    }
    const done = () => {
      if (window.pannellum?.viewer) resolve();
      else reject(new Error("Pannellum not available"));
    };
    const existing = document.querySelector('script[src*="pannellum"]');
    if (existing) {
      if (window.pannellum?.viewer) {
        done();
        return;
      }
      existing.addEventListener("load", done);
      existing.addEventListener("error", () => reject(new Error("Failed to load 360 viewer")));
      return;
    }
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js";
    s.async = true;
    s.onload = done;
    s.onerror = () => reject(new Error("Failed to load 360 viewer"));
    document.body.appendChild(s);
  });
  return pannellumLoadPromise;
}

const VenueDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const searchState = location.state;

  const [date, setDate] = useState(() => {
    if (searchState?.date) {
      const d = new Date(searchState.date);
      return isNaN(d.getTime()) ? new Date() : d;
    }
    return new Date();
  });
  const [travelers, setTravelers] = useState(Number(searchState?.travelers) || 2);
  const [checkInTime, setCheckInTime] = useState("9:00 AM");
  const [checkOutTime, setCheckOutTime] = useState("11:00 AM");
  const [venue, setVenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [availability, setAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState(null);
  const [menuGuests, setMenuGuests] = useState(1);
  const [selectedPartyType, setSelectedPartyType] = useState("");
  const [selectedRoomType, setSelectedRoomType] = useState(() => getDefaultRoomTypeByGuests(Number(searchState?.travelers) || 2));
  const timeSlots = ["7:30 AM", "8:00 AM", "8:30 AM", "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "2:00 PM", "4:00 PM", "6:00 PM"];
  const timeSlotIndex = (t) => timeSlots.indexOf(t);
  const isCheckOutValid = timeSlotIndex(checkOutTime) >= timeSlotIndex(checkInTime);
  const setCheckIn = (time) => {
    setCheckInTime(time);
    if (timeSlotIndex(checkOutTime) < timeSlotIndex(time)) setCheckOutTime(time);
  };
  const setCheckOut = (time) => {
    if (timeSlotIndex(time) >= timeSlotIndex(checkInTime)) setCheckOutTime(time);
  };

  const venueMenus = Array.isArray(venue?.menu) ? venue.menu.filter((m) => m && m.menuName) : [];
  const venuePartyOptions = partyTypesForVenue(venue?.partyTypes);
  const totalFoodCost = selectedMenu && menuGuests >= 0 ? (Number(selectedMenu.menuPrice) || 0) * Math.max(0, menuGuests) : 0;
  const pricedRoomTypes = ROOM_TYPES.filter((room) => (Number(venue?.roomPricing?.[room.key]) || 0) > 0);
  const effectiveRoomTypes = pricedRoomTypes.length > 0 ? pricedRoomTypes : ROOM_TYPES;
  const selectedRoomPrice = (() => {
    if (pricedRoomTypes.length > 0) {
      return Number(venue?.roomPricing?.[selectedRoomType]) || 0;
    }
    return Number(venue?.pricePerDay) || 0;
  })();
  const isBanquetVenue =
    isBanquetVenueCategory(venue) || isFlatDailyRateVenue(venue, pricedRoomTypes.length);
  const banquetCapacityUnits = Math.max(1, Number(venue?.capacity) || 1);
  const venueTotal = isBanquetVenue ? selectedRoomPrice : selectedRoomPrice * travelers;
  const grandTotal = venueTotal + totalFoodCost;
  const selectedRoomMeta = effectiveRoomTypes.find((room) => room.key === selectedRoomType) || effectiveRoomTypes[0] || null;

  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [reviewRating, setReviewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const loggedInUser = (() => {
    try {
      const raw = sessionStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  })();

  const dateStr = date.toISOString().split("T")[0];
  useEffect(() => {
    if (!venue?._id) return;
    let cancelled = false;
    setAvailabilityLoading(true);
    fetch(`${API_BASE}/${venue._id}/availability?date=${encodeURIComponent(dateStr)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (!cancelled && data) setAvailability(data); })
      .catch(() => setAvailability(null))
      .finally(() => { if (!cancelled) setAvailabilityLoading(false); });
    return () => { cancelled = true; };
  }, [venue?._id, dateStr]);

  // Load venue from database
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const fetchVenue = async (baseUrl) => {
          const res = await fetch(`${baseUrl}/${id}`);
          const data = await res.json().catch(() => null);
          return { res, data };
        };

        let { res, data } = await fetchVenue(API_BASE);

        const missingRoomPricing =
          !data ||
          !data.roomPricing ||
          typeof data.roomPricing !== "object" ||
          Object.values(data.roomPricing).every((v) => (Number(v) || 0) <= 0);

        // Fallback when proxy fails OR when proxy returns venue without room pricing.
        if (!res.ok || missingRoomPricing) {
          const fallback = await fetchVenue(API_FALLBACK);
          if (fallback.res.ok && fallback.data) {
            res = fallback.res;
            data = fallback.data;
          }
        }

        if (!res.ok || !data) throw new Error(data?.message || "Failed to load venue");
        if (!cancelled) {
          setVenue(data);
          setCurrentImageIndex(0);
        }
      } catch (e) {
        console.error("Error loading venue:", e);
        if (!cancelled) setError(e?.message || "Failed to load venue");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (id) load();
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    if (!venue?._id) return;
    let cancelled = false;
    setReviewsLoading(true);
    fetch(`${API_BASE}/${venue._id}/reviews`)
      .then((r) => (r.ok ? r.json() : { reviews: [], averageRating: 0, totalReviews: 0 }))
      .then((data) => {
        if (!cancelled) {
          setReviews(data.reviews || []);
          setAverageRating(data.averageRating ?? 0);
          setTotalReviews(data.totalReviews ?? 0);
        }
      })
      .catch(() => { if (!cancelled) setReviews([]); })
      .finally(() => { if (!cancelled) setReviewsLoading(false); });
    return () => { cancelled = true; };
  }, [venue?._id]);

  useEffect(() => {
    if (!venue) return;
    const desired = getDefaultRoomTypeByGuests(travelers);
    const availableKeys = effectiveRoomTypes.map((room) => room.key);
    const nextRoomType = availableKeys.includes(desired) ? desired : availableKeys[0];
    const isCurrentValid = selectedRoomType && availableKeys.includes(selectedRoomType);
    // Only auto-select when current selection is empty/invalid.
    // Do not overwrite user-selected room type on every render.
    if (!isCurrentValid && nextRoomType && nextRoomType !== selectedRoomType) {
      setSelectedRoomType(nextRoomType);
    }
  }, [venue, travelers, selectedRoomType, effectiveRoomTypes]);

  const partyTypesKey = Array.isArray(venue?.partyTypes) ? [...venue.partyTypes].map(String).sort().join("|") : "";
  useEffect(() => {
    if (!venue?._id) return;
    const opts = partyTypesForVenue(venue.partyTypes);
    if (opts.length === 0) {
      setSelectedPartyType("");
      return;
    }
    setSelectedPartyType((prev) => (prev && opts.some((o) => o.value === prev) ? prev : opts[0].value));
  }, [venue?._id, partyTypesKey]);

  const panoramaHostId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const panoramaSrc = useMemo(() => {
    const raw = venue?.panoramaImage;
    if (raw == null || typeof raw !== "string") return "";
    const t = raw.trim();
    return t ? resolveVenueImage(t) : "";
  }, [venue?.panoramaImage]);

  useEffect(() => {
    if (!panoramaSrc || !venue?._id) return undefined;
    let cancelled = false;
    let viewer = null;
    const hostId = `pannellum-host-${panoramaHostId}`;

    (async () => {
      try {
        await ensurePannellumLoaded();
        if (cancelled) return;
        const host = document.getElementById(hostId);
        if (!host || !host.isConnected) return;
        host.innerHTML = "";
        viewer = window.pannellum.viewer(host, {
          type: "equirectangular",
          panorama: panoramaSrc,
          autoLoad: true,
          showZoomCtrl: true,
          compass: false,
        });
      } catch (e) {
        console.error("360 viewer:", e);
      }
    })();

    return () => {
      cancelled = true;
      if (viewer && typeof viewer.destroy === "function") {
        try {
          viewer.destroy();
        } catch {
          /* ignore */
        }
      }
      const host = document.getElementById(hostId);
      if (host?.isConnected) host.innerHTML = "";
    };
  }, [panoramaSrc, venue?._id, panoramaHostId]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setReviewError("");
    if (reviewRating < 1 || reviewRating > 5) {
      setReviewError("Please select a rating from 1 to 5 stars.");
      return;
    }
    if (!loggedInUser && !reviewerName.trim()) {
      setReviewError("Please enter your name.");
      return;
    }
    setReviewSubmitting(true);
    const token = sessionStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const body = { rating: reviewRating, reviewText: reviewText.trim(), reviewerName: reviewerName.trim() };
    const url = `${API_BASE}/${venue._id}/reviews`;
    const fallbackUrl = `http://127.0.0.1:3001/api/venues/${venue._id}/reviews`;
    const doPost = (targetUrl, h = headers) => fetch(targetUrl, { method: "POST", headers: h, body: JSON.stringify(body) });
    try {
      let res = await doPost(url);
      if (!res.ok && (res.status === 401)) {
        const guestHeaders = { "Content-Type": "application/json" };
        res = await doPost(url, guestHeaders);
        if (!res.ok && (res.status === 404 || res.status === 502)) res = await doPost(fallbackUrl, guestHeaders);
      } else if (!res.ok && (res.status === 404 || res.status === 502 || res.type === "error")) {
        res = await doPost(fallbackUrl);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data && typeof data.message === "string" ? data.message : `Failed to submit review${res.status ? ` (${res.status})` : ""}.`;
        setReviewError(msg);
        return;
      }
      if (data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setTotalReviews((prev) => prev + 1);
        const newAvg = ((averageRating * totalReviews) + data.review.rating) / (totalReviews + 1);
        setAverageRating(Math.round(newAvg * 10) / 10);
      }
      setReviewRating(0);
      setReviewText("");
      setReviewerName("");
    } catch (err) {
      setReviewError("Network error. Please check the backend is running on port 3001 and try again.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#1E40AF] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading venue details...</p>
        </div>
      </div>
    );
  }
  
  // Ensure venue exists
  if (!venue) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Venue Not Found</h1>
          <p className="text-gray-600 mb-6">{error || "The venue you're looking for doesn't exist."}</p>
          <button
            onClick={() => navigate('/venue')}
            className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white px-6 py-3 rounded-lg font-semibold hover:from-[#1E3A8A] hover:to-[#059669] transition-all"
          >
            Back to Venues
          </button>
        </div>
      </div>
    );
  }

  const handleBookNow = () => {
    if (venuePartyOptions.length > 0 && !selectedPartyType) {
      alert("Please select a party type for your event.");
      return;
    }
    const price = Number(selectedRoomPrice || 0);
    if (isBanquetVenue) {
      const foodCost = selectedMenu ? (Number(selectedMenu.menuPrice) || 0) * Math.max(0, menuGuests) : 0;
      const total = price + foodCost;
      navigate("/booking", {
        state: {
          venueId: venue._id,
          date,
          travelers: 1,
          guestCount: banquetCapacityUnits,
          isBanquetVenue: true,
          checkInTime,
          checkOutTime: "",
          venueName: venue.name,
          price,
          selectedRoomType: "",
          total,
          selectedMenu: selectedMenu ? selectedMenu.menuName : null,
          menuPrice: selectedMenu ? Number(selectedMenu.menuPrice) : null,
          menuGuests: selectedMenu ? Math.max(0, menuGuests) : null,
          totalFoodCost: foodCost,
          partyType: venuePartyOptions.length > 0 ? selectedPartyType : "",
          partyTypeRequired: venuePartyOptions.length > 0,
        },
      });
      return;
    }
    const venueTotalAmount = travelers * price;
    const foodCost = selectedMenu ? (Number(selectedMenu.menuPrice) || 0) * Math.max(0, menuGuests) : 0;
    const total = venueTotalAmount + foodCost;
    navigate("/booking", {
      state: {
        venueId: venue._id,
        date,
        travelers,
        checkInTime,
        checkOutTime,
        venueName: venue.name,
        price,
        selectedRoomType,
        total,
        selectedMenu: selectedMenu ? selectedMenu.menuName : null,
        menuPrice: selectedMenu ? Number(selectedMenu.menuPrice) : null,
        menuGuests: selectedMenu ? Math.max(0, menuGuests) : null,
        totalFoodCost: foodCost,
        partyType: venuePartyOptions.length > 0 ? selectedPartyType : "",
        partyTypeRequired: venuePartyOptions.length > 0,
      },
    });
  };

  const nextImage = () => {
    if (venue.images && venue.images.length > 0) {
      setCurrentImageIndex((prev) => (prev + 1) % venue.images.length);
    }
  };

  const prevImage = () => {
    if (venueImages.length > 0) {
      setCurrentImageIndex((prev) => (prev - 1 + venueImages.length) % venueImages.length);
    }
  };

  const venueImages = (() => {
    const raw = venue.images;
    if (Array.isArray(raw)) {
      const list = raw
        .map((u) => resolveVenueImage(u))
        .filter(Boolean);
      if (list.length > 0) return list;
    }
    if (typeof raw === "string" && raw.trim()) return [resolveVenueImage(raw)];
    return [FALLBACK_IMAGE];
  })();
  const uploadedImages = venueImages.filter((src) => src && src !== FALLBACK_IMAGE);
  const orderedImages = [...uploadedImages].sort((a, b) => {
    const score = (src) => {
      if (!src) return 99;
      if (/^https?:\/\//i.test(src)) return 0;
      if (/^blob:/i.test(src)) return 1;
      if (/^\/?uploads\//i.test(src)) return 2;
      if (/^data:image\//i.test(src)) return 3;
      return 4;
    };
    return score(a) - score(b);
  });
  const safeImageIndex =
    orderedImages.length > 0
      ? Math.min(currentImageIndex, orderedImages.length - 1)
      : 0;
  const activeImage = orderedImages[safeImageIndex] || FALLBACK_IMAGE;
  const venueAmenities = Array.isArray(venue.amenities) && venue.amenities.length > 0 ? venue.amenities : [];

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section with Image */}
      <div className="max-w-7xl mx-auto px-6 pt-8">
        <div className="rounded-2xl overflow-hidden border border-gray-200 bg-white shadow-sm">
          <div className="relative h-[320px] md:h-[500px] bg-gray-100">
            <img
              key={activeImage}
              src={activeImage}
              alt={venue.name}
              className="w-full h-full object-cover"
              loading="eager"
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
            />
            {orderedImages.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/85 hover:bg-white text-gray-800 px-2 py-1 rounded-md shadow"
                >
                  ←
                </button>
                <button
                  onClick={nextImage}
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/85 hover:bg-white text-gray-800 px-2 py-1 rounded-md shadow"
                >
                  →
                </button>
              </>
            )}
          </div>
          <div className="p-4 md:p-6">
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">{venue.name}</h1>
            <div className="mt-2 flex items-center gap-4 text-gray-700">
              <div className="flex items-center gap-2">
                <FaMapMarkerAlt className="text-[#10B981]" />
                <span>{venue.city}{venue.address ? `, ${venue.address}` : ""}</span>
              </div>
              <div className="flex items-center gap-2">
                <FaStar className="text-yellow-400" />
                <span>{averageRating > 0 ? averageRating.toFixed(1) : "—"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-3 gap-8">
          {/* Left Column - Venue Details */}
          <div className="md:col-span-2 space-y-8">
            {/* Description */}
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                About <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">{venue.name}</span>
              </h2>
              <p className="text-gray-600 text-lg leading-relaxed">
                {venue.description}
              </p>
            </div>

            {panoramaSrc ? (
              <div className="bg-white p-6 rounded-2xl border border-gray-100">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">360° view</h3>
                <p className="text-sm text-gray-500 mb-4">Click and drag to look around the space.</p>
                <div
                  id={`pannellum-host-${panoramaHostId}`}
                  className="w-full h-[min(420px,55vh)] min-h-[280px] rounded-xl overflow-hidden border border-gray-200 bg-gray-900"
                />
              </div>
            ) : null}

            {/* Amenities */}
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Amenities</h3>
              {venueAmenities.length === 0 ? (
                <p className="text-gray-600">No amenities listed.</p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {venueAmenities.map((amenity, index) => (
                    <div key={index} className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg">
                      {amenity.includes("WiFi") && <FaWifi className="text-[#1E40AF]" />}
                      {amenity.includes("Parking") && <FaParking className="text-[#1E40AF]" />}
                      {amenity.includes("Restaurant") && <FaUtensils className="text-[#1E40AF]" />}
                      <span className="text-gray-700 font-medium">{amenity}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white p-6 rounded-2xl border border-gray-100">
                <h3 className="text-2xl font-bold text-gray-900 mb-4">🍽 Available Food Packages</h3>
                {venueMenus.length > 0 ? (
                  <>
                    <div className="space-y-3">
                      {venueMenus.map((m, index) => (
                        <label key={index} className="flex items-center gap-3 p-3 rounded-xl border-2 border-gray-100 hover:border-[#1E40AF]/30 cursor-pointer">
                          <input
                            type="radio"
                            name="venueMenu"
                            checked={selectedMenu === m}
                            onChange={() => setSelectedMenu(m)}
                            className="w-4 h-4 text-[#1E40AF]"
                          />
                          <span className="font-semibold text-gray-900 flex-1">{m.menuName}</span>
                          <span className="text-[#10B981] font-medium">NPR {Number(m.menuPrice).toLocaleString()} per person</span>
                        </label>
                      ))}
                    </div>
                    <p className="text-sm text-gray-500 mt-2">
                      {isBanquetVenue
                        ? "Optional: select a package and set how many guests the food is for in the booking panel."
                        : "Select a package and enter number of guests for food in the booking card."}
                    </p>
                  </>
                ) : (
                  <p className="text-gray-500">No food packages added for this venue.</p>
                )}
            </div>

            {venuePartyOptions.length > 0 && (
              <div className="bg-white p-6 rounded-2xl border border-gray-100">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Party type</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Select the kind of event you are booking. This is saved with your reservation
                  {isBanquetVenue ? " (choose event start time in the booking panel on the right)." : " (choose check-in / check-out times in the booking panel on the right)."}
                </p>
                <div className="space-y-2">
                  {venuePartyOptions.map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${
                        selectedPartyType === opt.value ? "border-[#1E40AF] bg-blue-50/50" : "border-gray-100 hover:border-[#1E40AF]/30"
                      }`}
                    >
                      <input
                        type="radio"
                        name="venuePartyType"
                        checked={selectedPartyType === opt.value}
                        onChange={() => setSelectedPartyType(opt.value)}
                        className="w-4 h-4 text-[#1E40AF]"
                      />
                      <span className="font-medium text-gray-900">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* What's Included */}
            <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-2xl border border-gray-100">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">What's Included</h3>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-center space-x-2">
                  <FaStar className="text-[#10B981]" size={16} />
                  <span>Free cancellation up to 24 hours before</span>
                </li>
                <li className="flex items-center space-x-2">
                  <FaStar className="text-[#10B981]" size={16} />
                  <span>Reserve now & pay later</span>
                </li>
                <li className="flex items-center space-x-2">
                  <FaStar className="text-[#10B981]" size={16} />
                  <span>Lowest price guarantee</span>
                </li>
                <li className="flex items-center space-x-2">
                  <FaStar className="text-[#10B981]" size={16} />
                  <span>24/7 customer support</span>
                </li>
              </ul>
            </div>

            {/* Location Map - below What's Included; uses venue map link when set */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100">
              <h3 className="text-2xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                <FaMapMarkerAlt className="text-[#10B981]" />
                Location
              </h3>
              <p className="text-gray-600 mb-4">
                {[venue.address, venue.city].filter(Boolean).join(", ") || "Address not specified"}
              </p>
              {(() => {
                const rawLink = (venue.mapLink && typeof venue.mapLink === "string") ? venue.mapLink.trim() : "";
                const fallbackQuery = [venue.address, venue.city].filter(Boolean).join(", ") || venue.name;
                const fallbackSrc = `https://www.google.com/maps?q=${encodeURIComponent(fallbackQuery)}&output=embed`;

                function toEmbedUrl(url) {
                  if (!url) return null;
                  const u = url.trim();
                  if (u.includes("/embed") || u.includes("output=embed")) return u;
                  if (u.includes("goo.gl/maps") || u.includes("maps.app.goo.gl")) return null;
                  if (u.startsWith("https://www.google.com/maps") || u.startsWith("https://google.com/maps")) {
                    const atMatch = u.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*),(\d+)z/);
                    if (atMatch) {
                      const [, lat, lng, zoom] = atMatch;
                      return `https://www.google.com/maps?q=${lat},${lng}&z=${zoom}&output=embed`;
                    }
                    const sep = u.includes("?") ? "&" : "?";
                    return u + sep + "output=embed";
                  }
                  return `https://www.google.com/maps?q=${encodeURIComponent(u)}&output=embed`;
                }

                const iframeSrc = toEmbedUrl(rawLink) || fallbackSrc;
                return (
                  <>
                    {rawLink && (
                      <a
                        href={rawLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-[#1E40AF] hover:text-[#10B981] font-medium mb-3"
                      >
                        View on Google Maps
                      </a>
                    )}
                    <div className="w-full h-80 rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
                      <iframe
                        title="Venue location"
                        src={iframeSrc}
                        className="w-full h-full border-0"
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  </>
                );
              })()}
            </div>

            {/* More images - below map */}
            {orderedImages.length > 0 && (
              <div className="bg-white p-6 rounded-2xl border border-gray-100">
                <h3 className="text-2xl font-bold text-gray-900 mb-4">More images</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {orderedImages.map((url, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setCurrentImageIndex(index)}
                      className={`aspect-video rounded-xl overflow-hidden border-2 transition-all focus:outline-none focus:ring-2 focus:ring-[#1E40AF] ${
                        currentImageIndex === index ? "border-[#1E40AF] ring-2 ring-[#1E40AF]/30" : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <img
                        src={url}
                        alt={`${venue.name} ${index + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = FALLBACK_IMAGE;
                        }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews & Rating */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100">
              <h3 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaStar className="text-[#10B981]" /> Reviews & Rating
              </h3>
              {reviewsLoading ? (
                <p className="text-gray-500">Loading reviews...</p>
              ) : (
                <>
                  <div className="flex items-center gap-4 mb-6 p-4 bg-gray-50 rounded-xl">
                    <div className="text-4xl font-bold text-gray-900">{averageRating > 0 ? averageRating.toFixed(1) : "—"}</div>
                    <div>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <FaStar
                            key={star}
                            className={star <= Math.round(averageRating) ? "text-amber-400" : "text-gray-300"}
                            size={20}
                          />
                        ))}
                      </div>
                      <p className="text-gray-600 text-sm mt-1">{totalReviews} {totalReviews === 1 ? "review" : "reviews"}</p>
                    </div>
                  </div>

                  {/* Write a review */}
                  <form onSubmit={handleSubmitReview} className="mb-8 p-4 border-2 border-gray-100 rounded-xl bg-gray-50/50">
                    <p className="font-semibold text-gray-800 mb-3">Write a review</p>
                    <div className="mb-3">
                      <span className="text-sm font-medium text-gray-700 mr-2">Your rating:</span>
                      <div
                        className="inline-flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-2 py-1"
                        onMouseLeave={() => setHoverRating(0)}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            onMouseEnter={() => setHoverRating(star)}
                            aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                            className="p-0.5 bg-transparent border-0 outline-none focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30 rounded transition-transform hover:scale-110"
                          >
                            <svg
                              width="26"
                              height="26"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                              className={star <= (hoverRating || reviewRating) ? "drop-shadow-sm" : ""}
                            >
                              <path
                                d="M12 2.5l2.92 5.91 6.52.95-4.72 4.6 1.11 6.49L12 17.4l-5.83 3.06 1.11-6.49-4.72-4.6 6.52-.95L12 2.5z"
                                fill={star <= (hoverRating || reviewRating) ? "#fbbf24" : "#ffffff"}
                                stroke={star <= (hoverRating || reviewRating) ? "#f59e0b" : "#94a3b8"}
                                strokeWidth="1.5"
                              />
                            </svg>
                          </button>
                        ))}
                      </div>
                    </div>
                    {!loggedInUser && (
                      <div className="mb-3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Your name</label>
                        <input
                          type="text"
                          value={reviewerName}
                          onChange={(e) => setReviewerName(e.target.value)}
                          placeholder="Enter your name"
                          className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none"
                        />
                      </div>
                    )}
                    <div className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Your review (optional)</label>
                      <textarea
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        placeholder="Share your experience..."
                        rows={3}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none resize-none"
                      />
                    </div>
                    {reviewError && <p className="text-red-600 text-sm mb-2">{reviewError}</p>}
                    <button
                      type="submit"
                      disabled={reviewSubmitting}
                      className="px-5 py-2.5 bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white font-semibold rounded-lg hover:opacity-90 disabled:opacity-50 transition-all"
                    >
                      {reviewSubmitting ? "Submitting…" : "Submit review"}
                    </button>
                  </form>

                  {/* Review list */}
                  <div className="space-y-4">
                    {reviews.length === 0 ? (
                      <p className="text-gray-500">No reviews yet. Be the first to review!</p>
                    ) : (
                      reviews.map((r) => (
                        <div key={r._id} className="p-4 border border-gray-100 rounded-xl">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-semibold text-gray-800">{r.reviewerName || "Guest"}</span>
                            <div className="flex gap-0.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <FaStar
                                  key={star}
                                  className={star <= (r.rating || 0) ? "text-amber-400" : "text-gray-300"}
                                  size={14}
                                />
                              ))}
                            </div>
                          </div>
                          {r.reviewText && <p className="text-gray-600 text-sm">{r.reviewText}</p>}
                          <p className="text-gray-400 text-xs mt-2">
                            {r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : ""}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>

          </div>

          {/* Right Column - Booking Card */}
          <div className="md:col-span-1">
            <div className="sticky top-6 bg-white rounded-xl border-2 border-gray-100 shadow-2xl p-6 space-y-6">
              <div>
                <div className="text-3xl font-bold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent mb-2">
                  NPR {Number(selectedRoomPrice || 0).toLocaleString()}
                </div>
                <p className="text-gray-600">
                  {isBanquetVenue ? "per day (event booking)" : "per person (based on room type)"}
                </p>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <label className="block text-sm font-semibold text-gray-700 mb-3">Select Date</label>
                <input
                  type="date"
                  value={date.toISOString().split('T')[0]}
                  onChange={(e) => {
                    const newDate = new Date(e.target.value);
                    if (!isNaN(newDate.getTime())) {
                      setDate(newDate);
                    }
                  }}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                />
              </div>

              {!isBanquetVenue && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">Room type</label>
                  <select
                    value={selectedRoomType}
                    onChange={(e) => setSelectedRoomType(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                  >
                    {effectiveRoomTypes.map((room) => {
                      const displayPrice =
                        pricedRoomTypes.length > 0
                          ? Number(venue?.roomPricing?.[room.key]) || 0
                          : Number(venue?.pricePerDay) || 0;
                      return (
                        <option key={room.key} value={room.key}>
                          {room.label} - NPR {displayPrice.toLocaleString()}
                        </option>
                      );
                    })}
                  </select>
                  <p className="text-xs text-gray-500 mt-2">
                    {selectedRoomMeta?.description || "Choose your preferred room type."}
                  </p>
                </div>
              )}

              {!isBanquetVenue && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <FaUsers className="text-[#1E40AF]" /> Number of Travelers
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={travelers}
                    onChange={(e) => setTravelers(Math.max(1, Number(e.target.value)))}
                    className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                  />
                </div>
              )}

              {venueMenus.length > 0 && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">Number of guests (for food)</label>
                    <input
                      type="number"
                      min="0"
                      value={menuGuests}
                      onChange={(e) => setMenuGuests(Math.max(0, Number(e.target.value)))}
                      className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-[#1E40AF] focus:outline-none transition-colors"
                    />
                  </div>
                  {selectedMenu && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                      <p className="text-sm font-semibold text-gray-700">Selected: {selectedMenu.menuName}</p>
                      <p className="text-sm text-gray-600">Price per person: NPR {Number(selectedMenu.menuPrice).toLocaleString()}</p>
                      <p className="text-sm text-gray-600">Guests: {menuGuests}</p>
                      <p className="text-lg font-bold text-[#10B981] mt-1">Total Food Cost: NPR {totalFoodCost.toLocaleString()}</p>
                    </div>
                  )}
                </>
              )}

              {availabilityLoading && <p className="text-sm text-gray-500">Checking availability…</p>}
              {!availabilityLoading && availability && (
                availability.remaining === 0 ? (
                  <p className="text-sm font-medium text-rose-600 bg-rose-50 p-3 rounded-lg">The hotel is fully booked for this date.</p>
                ) : (
                  <p className="text-sm font-medium text-emerald-700 bg-emerald-50 p-3 rounded-lg">
                    {availability.remaining} spot{availability.remaining === 1 ? "" : "s"} left (capacity {availability.capacity})
                  </p>
                )
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <FaRegClock className="text-[#1E40AF]" /> {isBanquetVenue ? "Event start time" : "Check-in time"}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                  {timeSlots.map((time) => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => setCheckIn(time)}
                      className={`w-full px-3 py-2 rounded-lg font-medium transition-all text-sm ${
                        time === checkInTime
                          ? "bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white border-0"
                          : "bg-white border-2 border-gray-200 hover:border-[#1E40AF] text-gray-700"
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>
                {!isBanquetVenue && (
                  <>
                    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2 mt-3">
                      <FaRegClock className="text-[#10B981]" /> Check-out time
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {timeSlots.map((time) => {
                        const disabled = timeSlotIndex(time) < timeSlotIndex(checkInTime);
                        return (
                          <button
                            key={time}
                            type="button"
                            disabled={disabled}
                            onClick={() => setCheckOut(time)}
                            className={`w-full px-3 py-2 rounded-lg font-medium transition-all text-sm ${
                              disabled
                                ? "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
                                : time === checkOutTime
                                  ? "bg-gradient-to-r from-[#10B981] to-[#059669] text-white border-0"
                                  : "bg-white border-2 border-gray-200 hover:border-[#10B981] text-gray-700"
                            }`}
                          >
                            {time}
                          </button>
                        );
                      })}
                    </div>
                    {!isCheckOutValid && (
                      <p className="text-amber-600 text-xs mt-1">Check-out must be at or after check-in.</p>
                    )}
                  </>
                )}
                <p className="text-gray-500 text-xs mt-2">
                  {isBanquetVenue ? `Event start: ${checkInTime}` : `${checkInTime} – ${checkOutTime}`}
                </p>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-gray-600">
                    <span>
                      {isBanquetVenue
                        ? `Price per day (NPR ${Number(selectedRoomPrice || 0).toLocaleString()})`
                        : `${selectedRoomMeta?.label || "Room"} (${travelers} × NPR ${Number(selectedRoomPrice || 0).toLocaleString()})`}
                    </span>
                    <span>NPR {venueTotal.toLocaleString()}</span>
                  </div>
                  {selectedMenu && (
                    <div className="flex justify-between text-gray-600">
                      <span>Food ({selectedMenu.menuName})</span>
                      <span>NPR {totalFoodCost.toLocaleString()}</span>
                    </div>
                  )}
                  {venuePartyOptions.length > 0 && selectedPartyType && (
                    <div className="flex justify-between text-gray-600">
                      <span>Party type</span>
                      <span className="font-medium text-gray-800">
                        {venuePartyOptions.find((o) => o.value === selectedPartyType)?.label || selectedPartyType}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                  <span className="text-gray-700 font-semibold">Total Price</span>
                  <span className="text-2xl font-bold text-gray-900">
                    NPR {grandTotal.toLocaleString()}
                  </span>
                </div>
                <button 
                  onClick={() => {
                    if (!isBanquetVenue && !isCheckOutValid) {
                      alert("Please select a check-out time at or after check-in time.");
                      return;
                    }
                    const needGuests = isBanquetVenue ? banquetCapacityUnits : travelers;
                    if (availability && availability.remaining !== null && (availability.remaining === 0 || needGuests > availability.remaining)) {
                      alert("The hotel is fully booked for this date. Please choose another date.");
                      return;
                    }
                    handleBookNow();
                  }}
                  disabled={
                    (!isBanquetVenue && !isCheckOutValid) ||
                    (venuePartyOptions.length > 0 && !selectedPartyType) ||
                    (availability &&
                      availability.remaining !== null &&
                      (availability.remaining === 0 ||
                        (isBanquetVenue ? banquetCapacityUnits > availability.remaining : travelers > availability.remaining)))
                  }
                  className="w-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white hover:from-[#1E3A8A] hover:to-[#059669] shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all py-6 text-lg font-semibold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  Book Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VenueDetails;
