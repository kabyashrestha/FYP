import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useCompare } from "../context/CompareContext";
import { ArrowLeft, Wifi, Car, Waves, Check, X, Star } from "lucide-react";

const API_BASE = "/api/venues";
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&h=800&fit=crop";

const serviceKeys = [
  { key: "wifi", label: "WiFi", icon: Wifi },
  { key: "parking", label: "Parking", icon: Car },
  { key: "pool", label: "Pool", icon: Waves },
];

const hasService = (amenities, key) => {
  if (!Array.isArray(amenities)) return false;
  const lower = amenities.map((a) => String(a).toLowerCase());
  if (key === "wifi") return lower.some((a) => a.includes("wifi") || a.includes("wi-fi"));
  if (key === "parking") return lower.some((a) => a.includes("parking"));
  if (key === "pool") return lower.some((a) => a.includes("pool"));
  return false;
};

const Compare = () => {
  const navigate = useNavigate();
  const { selectedVenues, clearCompare, removeVenue, setCompareModeActive } = useCompare();
  const [ratings, setRatings] = useState({});

  // Exit compare mode when viewing comparison so Venue page doesn’t show selectors on return
  useEffect(() => {
    setCompareModeActive(false);
  }, [setCompareModeActive]);

  useEffect(() => {
    if (selectedVenues.length === 0) return;
    const fetchRating = (id) =>
      fetch(`${API_BASE}/${id}/reviews`)
        .then((r) => (r.ok ? r.json() : {}))
        .then((data) => ({ id, rating: data.averageRating ?? 0 }))
        .catch(() => ({ id, rating: 0 }));

    Promise.all(selectedVenues.map((v) => fetchRating(v._id))).then((results) => {
      const map = {};
      results.forEach(({ id, rating }) => (map[id] = rating));
      setRatings(map);
    });
  }, [selectedVenues]);

  if (selectedVenues.length === 0) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6">
        <p className="text-gray-600 text-lg mb-4">No venues selected for comparison.</p>
        <button
          type="button"
          onClick={() => navigate("/venue")}
          className="text-[#1E40AF] font-semibold hover:underline"
        >
          Go to Venues →
        </button>
      </div>
    );
  }

  const prices = selectedVenues.map((v) => Number(v.pricePerDay) || 0);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const maxRating = Math.max(...selectedVenues.map((v) => ratings[v._id] || 0), 0.01);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate("/venue")}
              className="flex items-center gap-2 text-gray-600 hover:text-[#1E40AF] font-medium"
            >
              <ArrowLeft size={20} />
              Back to Venues
            </button>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              Compare <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Hotels</span>
            </h1>
            <button
              type="button"
              onClick={clearCompare}
              className="px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium"
            >
              Clear all
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Comparison table - responsive: horizontal scroll on small screens */}
        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-lg">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-200">
                <th className="text-left p-4 font-semibold text-gray-700 w-40 sm:w-48">Feature</th>
                {selectedVenues.map((venue) => (
                  <th key={venue._id} className="p-4 align-top border-l border-gray-100 min-w-[200px]">
                    <div className="flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => removeVenue(venue._id)}
                        className="text-gray-400 hover:text-red-500 text-sm mb-1"
                        aria-label="Remove from comparison"
                      >
                        Remove
                      </button>
                      <img
                        src={venue.images?.[0] || FALLBACK_IMAGE}
                        alt={venue.name}
                        className="w-full h-32 object-cover rounded-lg mb-3"
                        onError={(e) => (e.currentTarget.src = FALLBACK_IMAGE)}
                      />
                      <span className="font-bold text-gray-900 text-lg">{venue.name}</span>
                      <button
                        type="button"
                        onClick={() => navigate(`/venue/${venue._id}`)}
                        className="mt-2 text-sm text-[#1E40AF] font-medium hover:underline"
                      >
                        View details
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* Price */}
              <tr className="border-b border-gray-100 hover:bg-gray-50/50">
                <td className="p-4 font-medium text-gray-700">Price (per day)</td>
                {selectedVenues.map((venue) => {
                  const price = Number(venue.pricePerDay) || 0;
                  const isBest = price === minPrice && minPrice !== maxPrice;
                  return (
                    <td key={venue._id} className="p-4 border-l border-gray-100">
                      <span className={`font-semibold ${isBest ? "text-[#10B981]" : "text-gray-900"}`}>
                        NPR {price.toLocaleString()}
                        {isBest && (
                          <span className="ml-2 text-xs font-normal bg-[#10B981]/20 text-[#10B981] px-2 py-0.5 rounded-full">
                            Best value
                          </span>
                        )}
                      </span>
                    </td>
                  );
                })}
              </tr>
              {/* Rating */}
              <tr className="border-b border-gray-100 hover:bg-gray-50/50">
                <td className="p-4 font-medium text-gray-700">Rating</td>
                {selectedVenues.map((venue) => {
                  const r = ratings[venue._id];
                  const rating = typeof r === "number" ? r : 0;
                  const isBest = rating >= maxRating && maxRating > 0;
                  return (
                    <td key={venue._id} className="p-4 border-l border-gray-100">
                      <div className="flex items-center gap-2">
                        <Star className={`w-5 h-5 ${rating > 0 ? "text-amber-400" : "text-gray-300"}`} fill={rating > 0 ? "currentColor" : "none"} />
                        <span className={isBest && rating > 0 ? "text-[#10B981] font-semibold" : "text-gray-900"}>
                          {rating > 0 ? rating.toFixed(1) : "—"}
                        </span>
                        {isBest && rating > 0 && (
                          <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">Top rated</span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
              {/* Location */}
              <tr className="border-b border-gray-100 hover:bg-gray-50/50">
                <td className="p-4 font-medium text-gray-700">Location</td>
                {selectedVenues.map((venue) => (
                  <td key={venue._id} className="p-4 border-l border-gray-100 text-gray-600">
                    {[venue.city, venue.address].filter(Boolean).join(", ") || "—"}
                  </td>
                ))}
              </tr>
              {/* Capacity */}
              <tr className="border-b border-gray-100 hover:bg-gray-50/50">
                <td className="p-4 font-medium text-gray-700">Capacity</td>
                {selectedVenues.map((venue) => {
                  const cap = Number(venue.capacity) || 0;
                  const maxCap = Math.max(...selectedVenues.map((v) => Number(v.capacity) || 0), 0);
                  const isBest = cap === maxCap && maxCap > 0;
                  return (
                    <td key={venue._id} className="p-4 border-l border-gray-100">
                      <span className={isBest ? "text-[#1E40AF] font-semibold" : "text-gray-900"}>{cap > 0 ? cap : "—"} guests</span>
                    </td>
                  );
                })}
              </tr>
              {/* Services: WiFi, Pool, Parking */}
              {serviceKeys.map(({ key, label, icon: Icon }) => (
                <tr key={key} className="border-b border-gray-100 hover:bg-gray-50/50">
                  <td className="p-4 font-medium text-gray-700 flex items-center gap-2">
                    <Icon className="w-5 h-5 text-gray-500" />
                    {label}
                  </td>
                  {selectedVenues.map((venue) => {
                    const yes = hasService(venue.amenities, key);
                    return (
                      <td key={venue._id} className="p-4 border-l border-gray-100">
                        {yes ? (
                          <span className="inline-flex items-center gap-1 text-[#10B981]">
                            <Check className="w-5 h-5" />
                            Yes
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-gray-400">
                            <X className="w-5 h-5" />
                            No
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {/* Amenities (full list) */}
              <tr className="border-b border-gray-100 hover:bg-gray-50/50">
                <td className="p-4 font-medium text-gray-700">Amenities</td>
                {selectedVenues.map((venue) => (
                  <td key={venue._id} className="p-4 border-l border-gray-100">
                    {Array.isArray(venue.amenities) && venue.amenities.length > 0 ? (
                      <ul className="space-y-1 text-sm text-gray-600">
                        {venue.amenities.slice(0, 8).map((a, i) => (
                          <li key={i} className="flex items-center gap-1">
                            <Check className="w-4 h-4 text-[#10B981] flex-shrink-0" />
                            {String(a)}
                          </li>
                        ))}
                        {venue.amenities.length > 8 && (
                          <li className="text-gray-400">+{venue.amenities.length - 8} more</li>
                        )}
                      </ul>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 flex flex-wrap justify-center gap-4"
        >
          <button
            type="button"
            onClick={() => navigate("/venue")}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white font-semibold shadow-lg hover:shadow-xl transition-all"
          >
            Back to Venues
          </button>
          <button
            type="button"
            onClick={clearCompare}
            className="px-6 py-3 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50"
          >
            Clear comparison
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default Compare;
