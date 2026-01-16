import React, { useState } from 'react';
import { motion } from "framer-motion";
import { Link, useNavigate } from 'react-router-dom';
import { Filter, SlidersHorizontal } from 'lucide-react';

const soltee = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&h=400&fit=crop";

const venues = [
  { id: 1, name: "The soltee Kathmandu", image: soltee },
  { id: 2, name: "Hyaat", image: "https://via.placeholder.com/300" },
  { id: 3, name: "Marriot", image: "https://via.placeholder.com/300" },
  { id: 4, name: "Hilton", image: "https://via.placeholder.com/300" },
  { id: 5, name: "Hotel Timila", image: "https://via.placeholder.com/300" },
  { id: 6, name: "Green village Resort", image: "https://via.placeholder.com/300" },
  { id: 7, name: "Land Mark Banquet", image: "https://via.placeholder.com/300" },
  { id: 8, name: "The Malla Hotel", image: "https://via.placeholder.com/300" },
  { id: 9, name: "Annapurna Hotel", image: "https://via.placeholder.com/300" },
  { id: 10, name: "Hotel Mystic Moutain", image: "https://via.placeholder.com/300" },
  { id: 11, name: "Kantipur Temple House", image: "https://via.placeholder.com/300" },
  { id: 12, name: "Herenya Lyaku", image: "https://via.placeholder.com/300" },
  { id: 13, name: "Meghauli Serai", image: "https://via.placeholder.com/300" },
  { id: 14, name: "Tiger Tops Tharu Lodge", image: "https://via.placeholder.com/300" },
  { id: 15, name: "Barahi Jungle Lodge", image: "https://via.placeholder.com/300" },
  { id: 16, name: "Hotel Yak & Yeti", image: "https://via.placeholder.com/300" },
  { id: 17, name: "Shangri-La Kathmandu", image: "https://via.placeholder.com/300" },
  { id: 18, name: "Hotel Shanker", image: "https://via.placeholder.com/300" },
  { id: 19, name: "Aloft Kathmandu", image: "https://via.placeholder.com/300" },
  { id: 20, name: "Vivanta Kathmandu", image: "https://via.placeholder.com/300" },
  { id: 21, name: "Radisson Hotel Kathmandu", image: "https://via.placeholder.com/300" },
  { id: 22, name: "Gokarna Forest Resort", image: "https://via.placeholder.com/300" },
  { id: 23, name: "Dwarika's Hotel", image: "https://via.placeholder.com/300" },
  { id: 24, name: "Hotel Himalaya", image: "https://via.placeholder.com/300" },
  { id: 25, name: "Club Himalaya Nagarkot", image: "https://via.placeholder.com/300" },
  { id: 26, name: "Park Village Hotel", image: "https://via.placeholder.com/300" },
  { id: 27, name: "Kasara Resort", image: "https://via.placeholder.com/300" },
  { id: 28, name: "Fishtail Lodge Pokhara", image: "https://via.placeholder.com/300" },
  { id: 29, name: "Temple Tree Resort", image: "https://via.placeholder.com/300" },
  { id: 30, name: "Atithi Resort & Spa", image: "https://via.placeholder.com/300" },
  { id: 31, name: "Mount Kailash Resort", image: "https://via.placeholder.com/300" },
  { id: 32, name: "Hotel Barahi", image: "https://via.placeholder.com/300" },
  { id: 33, name: "Waterfront Resort Pokhara", image: "https://via.placeholder.com/300" },
  { id: 34, name: "Hotel Pokhara Grande", image: "https://via.placeholder.com/300" },
  { id: 35, name: "The Begnas Lake Resort", image: "https://via.placeholder.com/300" },
  { id: 36, name: "Taj Meghauli Serai", image: "https://via.placeholder.com/300" },
  { id: 37, name: "The Pavilions Himalayas", image: "https://via.placeholder.com/300" },
  { id: 38, name: "Hotel Country Villa", image: "https://via.placeholder.com/300" },
  { id: 39, name: "Panorama View Tower Hotel", image: "https://via.placeholder.com/300" },
  { id: 40, name: "Hotel View Point", image: "https://via.placeholder.com/300" },
  { id: 41, name: "Chandeshwori Hotel", image: "https://via.placeholder.com/300" },
  { id: 42, name: "Hotel Snow Peak", image: "https://via.placeholder.com/300" },
  { id: 43, name: "Hotel KGH Group", image: "https://via.placeholder.com/300" },
  { id: 44, name: "Baber Mahal Vilas", image: "https://via.placeholder.com/300" },
  { id: 45, name: "Hotel Moonlight", image: "https://via.placeholder.com/300" },
  { id: 46, name: "Hotel Buddha", image: "https://via.placeholder.com/300" },
  { id: 47, name: "Hotel Ganesh Himal", image: "https://via.placeholder.com/300" },
  { id: 48, name: "Hotel Encounter Nepal", image: "https://via.placeholder.com/300" },
  { id: 49, name: "Hotel Vajra", image: "https://via.placeholder.com/300" },
  { id: 50, name: "Ambassador Garden Home", image: "https://via.placeholder.com/300" },
];

// Pagination setup - Show 8 venues per page
const venuesPerPage = 9;

const Venue = () => {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [priceRange, setPriceRange] = useState([0, 10000]);
  const [showFilters, setShowFilters] = useState(false);

  // Calculate the index of the first and last venues on the current page
  const indexOfLastVenue = currentPage * venuesPerPage;
  const indexOfFirstVenue = indexOfLastVenue - venuesPerPage;
  const currentVenues = venues.slice(indexOfFirstVenue, indexOfLastVenue);

  // Change page
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  // Total pages calculation
  const totalPages = Math.ceil(venues.length / venuesPerPage);

  const handlePriceChange = (index, value) => {
    const newRange = [...priceRange];
    newRange[index] = parseInt(value);
    if (index === 0 && newRange[0] > newRange[1]) {
      newRange[1] = newRange[0];
    } else if (index === 1 && newRange[1] < newRange[0]) {
      newRange[0] = newRange[1];
    }
    setPriceRange(newRange);
  };

  return (
    <div className="min-h-screen bg-white py-12">
      {/* Header Section */}
      <div className="max-w-7xl mx-auto px-6 mb-12">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-block px-4 py-2 bg-gradient-to-r from-[#10B981] to-[#14B8A6] rounded-full text-white text-sm font-semibold mb-4">
            Premium Venues
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-4">
            Discover <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Exceptional</span> Venues
          </h1>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Browse through our curated collection of premium venues for your special events
          </p>
        </motion.div>

        {/* Filter Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-8">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center space-x-2 text-gray-700 hover:text-[#1E40AF] transition-colors font-semibold mb-4"
          >
            <SlidersHorizontal size={20} />
            <span>Filters</span>
          </button>

          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-6 pt-4 border-t border-gray-100"
            >
              {/* Price Range Slider */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-4">
                  Price Range: NPR {priceRange[0]} - NPR {priceRange[1]}
                </label>
                <div className="space-y-4">
                  <div className="relative">
                    <input
                      type="range"
                      min="0"
                      max="10000"
                      step="100"
                      value={priceRange[0]}
                      onChange={(e) => handlePriceChange(0, e.target.value)}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#1E40AF]"
                      style={{
                        background: `linear-gradient(to right, #1E40AF 0%, #1E40AF ${(priceRange[0] / 10000) * 100}%, #E5E7EB ${(priceRange[0] / 10000) * 100}%, #E5E7EB 100%)`
                      }}
                    />
                  </div>
                  <div className="relative">
                    <input
                      type="range"
                      min="0"
                      max="10000"
                      step="100"
                      value={priceRange[1]}
                      onChange={(e) => handlePriceChange(1, e.target.value)}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#10B981]"
                      style={{
                        background: `linear-gradient(to right, #E5E7EB 0%, #E5E7EB ${(priceRange[1] / 10000) * 100}%, #10B981 ${(priceRange[1] / 10000) * 100}%, #10B981 100%)`
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>NPR 0</span>
                    <span>NPR 10,000</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Venue Cards */}
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-8">
          {currentVenues.map((venue) => (
            <motion.div
              key={venue.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -8 }}
              className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 group cursor-pointer"
              onClick={() => navigate(`/venue/${venue.id}`)}
            >
              {/* Image */}
              <div className="relative overflow-hidden">
                <img
                  src={venue.image}
                  alt={venue.name}
                  className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>

              {/* Content */}
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#1E40AF] transition-colors">
                  {venue.name}
                </h3>
                <p className="text-gray-600 text-sm mb-4">
                  Experience the best ambiance for your event at {venue.name}.
                </p>

                {/* Reserve Button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/venue/${venue.id}`);
                  }}
                  className="w-full bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white px-6 py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all hover:from-[#1E3A8A] hover:to-[#059669]"
                >
                  Reserve Now
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Page Numbers Pagination */}
      <div className="flex justify-center items-center mt-16 mb-8">
        <div className="flex space-x-2">
          {/* Previous Button */}
          <button
            onClick={() => paginate(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              currentPage === 1
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-white text-[#1E40AF] hover:bg-[#1E40AF] hover:text-white border-2 border-[#1E40AF]'
            }`}
          >
            Previous
          </button>

          {/* Page Numbers */}
          {[...Array(totalPages)].map((_, index) => {
            const pageNum = index + 1;
            // Show first page, last page, current page, and pages around current
            if (
              pageNum === 1 ||
              pageNum === totalPages ||
              (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
            ) {
              return (
                <button
                  key={pageNum}
                  onClick={() => paginate(pageNum)}
                  className={`px-4 py-2 mx-1 rounded-lg font-semibold transition-all ${
                    currentPage === pageNum
                      ? 'bg-gradient-to-r from-[#1E40AF] to-[#10B981] text-white shadow-lg'
                      : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
                  }`}
                >
                  {pageNum}
                </button>
              );
            } else if (
              pageNum === currentPage - 2 ||
              pageNum === currentPage + 2
            ) {
              return <span key={pageNum} className="px-2 text-gray-400">...</span>;
            }
            return null;
          })}

          {/* Next Button */}
          <button
            onClick={() => paginate(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className={`px-4 py-2 rounded-lg font-semibold transition-all ${
              currentPage === totalPages
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-white text-[#1E40AF] hover:bg-[#1E40AF] hover:text-white border-2 border-[#1E40AF]'
            }`}
          >
            Next
          </button>
        </div>
      </div>

      {/* Link to About Page */}
      <div className="text-center mt-12 pb-8">
        <Link to="/about" className="text-lg font-semibold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent hover:from-[#1E3A8A] hover:to-[#059669] transition-all">
          Learn more about us →
        </Link>
      </div>
    </div>
  );
};

export default Venue;
