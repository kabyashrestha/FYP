import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useCompare } from "../context/CompareContext";
import { Scale } from "lucide-react";

const FALLBACK_IMAGE = "/lumina-logo.png";
const BACKEND_BASE = "http://127.0.0.1:3001";

function resolveVenueImage(imageValue) {
  const raw = typeof imageValue === "string" ? imageValue.trim() : "";
  if (!raw) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/uploads/")) return `${BACKEND_BASE}${raw}`;
  if (raw.startsWith("uploads/")) return `${BACKEND_BASE}/${raw}`;
  return raw;
}

const HotelCard = ({ venue, searchState }) => {
  const navigate = useNavigate();
  const { isSelected, toggleVenue, maxCompare, selectedVenues, compareModeActive } = useCompare();
  const selected = isSelected(venue._id);
  const canAddMore = selectedVenues.length < maxCompare;
  const showCompareControl = compareModeActive;

  const handleSelectCompare = (e) => {
    e.stopPropagation();
    if (selected) {
      toggleVenue(venue);
      return;
    }
    if (!canAddMore) return;
    toggleVenue(venue);
  };

  const handleCardClick = () => {
    navigate(`/venue/${venue._id}`, { state: searchState });
  };

  const handleReserveClick = (e) => {
    e.stopPropagation();
    navigate(`/venue/${venue._id}`, { state: searchState });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -8 }}
      className={`bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 border-2 group cursor-pointer ${
        selected ? "border-[#10B981] ring-2 ring-[#10B981]/30" : "border-gray-100"
      }`}
      onClick={handleCardClick}
    >
      {/* Image */}
      <div className="relative overflow-hidden">
        <img
          src={resolveVenueImage(venue.images?.[0])}
          alt={venue.name}
          className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-300"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        {/* Select to Compare - only when compare mode is on */}
        {showCompareControl && (
          <div className="absolute top-3 right-3 z-10">
            <button
              type="button"
              onClick={handleSelectCompare}
              disabled={!selected && !canAddMore}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg font-semibold text-sm shadow-lg transition-all ${
                selected
                  ? "bg-[#10B981] text-white"
                  : canAddMore
                  ? "bg-white/95 text-gray-800 hover:bg-[#10B981] hover:text-white"
                  : "bg-gray-300 text-gray-500 cursor-not-allowed"
              }`}
            >
              <Scale size={16} />
              {selected ? "Selected" : "Select to Compare"}
            </button>
          </div>
        )}
        {selected && (
          <div className="absolute top-3 left-3 z-10 w-8 h-8 rounded-full bg-[#10B981] flex items-center justify-center text-white font-bold text-sm">
            {selectedVenues.findIndex((v) => v._id === venue._id) + 1}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#1E40AF] transition-colors">
          {venue.name}
        </h3>
        <p className="text-gray-600 text-sm mb-4">
          {venue.city}
          {venue.category?.name ? ` • ${venue.category.name}` : ""}
        </p>

        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleReserveClick}
          className="w-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white px-6 py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all"
        >
          Reserve Now
        </motion.button>
      </div>
    </motion.div>
  );
};

export default HotelCard;
