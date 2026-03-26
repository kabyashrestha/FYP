import React from 'react';
import { FaStar, FaMapMarkerAlt, FaHeadset } from 'react-icons/fa';

const fallbackImage = "https://images.unsplash.com/photo-1519167758481-83f29da8c1b8?w=800&h=600&fit=crop";
const logoImage = "/lumina-logo.png";

const AboutUs = () => {
  return (
    <div className="min-h-screen font-sans text-gray-900 bg-white">
      {/* Main Section */}
      <div className="flex flex-col md:flex-row bg-gradient-to-br from-gray-50 to-white">
        {/* Left - Image grid */}
        <div className="relative md:w-1/2 h-[300px] md:h-[600px] bg-gradient-to-br from-[#1E40AF] to-[#10B981] flex justify-center items-center">
          <div className="absolute inset-0 bg-gradient-to-br from-[#1E40AF]/20 to-[#10B981]/20 z-0" />
          <div className="z-10 grid grid-cols-1 gap-4 w-[70%]">
            <img
              src={logoImage}
              alt="Lumina logo"
              className="w-full h-auto object-cover rounded-2xl shadow-2xl bg-white"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = fallbackImage;
              }}
            />
          </div>
        </div>

        {/* Right - About Text */}
        <div className="w-full md:w-1/2 flex justify-center items-center p-12">
          <div className="text-center">
            <div className="inline-block px-4 py-2 bg-gradient-to-r from-[#10B981] to-[#14B8A6] rounded-full text-white text-sm font-semibold mb-6">
              About Us
            </div>
            <h1 className="text-5xl md:text-7xl font-bold leading-tight mb-6">
              <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">
                ABOUT
              </span>
              <br />
              <span className="text-gray-900">US</span>
            </h1>
          </div>
        </div>
      </div>

      {/* Our Story Section */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Our <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Story</span>
            </h2>
            <div className="w-24 h-1 bg-gradient-to-r from-[#1E40AF] to-[#10B981] mx-auto mb-8"></div>
          </div>
          <div className="text-center space-y-6">
            <p className="text-lg leading-relaxed text-gray-700 max-w-3xl mx-auto">
              <span className="font-bold text-[#1E40AF]">Lumina</span> was born from the idea of simplifying event planning. Whether it's a wedding,
              corporate seminar, or a birthday celebration — we make venue discovery and booking hassle-free.
              We connect users with verified venues that suit their style and budget.
            </p>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              With a growing network and trusted reviews, <span className="font-semibold text-[#10B981]">Lumina</span> is the modern way to celebrate and organize events.
            </p>
          </div>
        </div>
      </section>

      {/* Why Choose Lumina Section */}
      <section className="py-24 px-6 bg-gradient-to-br from-gray-50 to-white">
        <div className="max-w-6xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Why Choose <span className="bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">Lumina</span>?
          </h2>
          <div className="w-24 h-1 bg-gradient-to-r from-[#1E40AF] to-[#10B981] mx-auto mb-12"></div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-8 bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all border border-gray-100 group">
              <div className="w-16 h-16 bg-black rounded-xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                <FaMapMarkerAlt className="text-3xl !text-white" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900">Location-Based Search</h3>
              <p className="text-gray-600">Find venues near you or any desired destination with just a few clicks.</p>
            </div>

            <div className="p-8 bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all border border-gray-100 group">
              <div className="w-16 h-16 bg-black rounded-xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                <FaStar className="text-3xl !text-white" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900">Trusted Reviews</h3>
              <p className="text-gray-600">Genuine feedback from real users helps you make confident decisions.</p>
            </div>

            <div className="p-8 bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all border border-gray-100 group">
              <div className="w-16 h-16 bg-black rounded-xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                <FaHeadset className="text-3xl !text-white" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-gray-900">24/7 Support</h3>
              <p className="text-gray-600">Our dedicated team is here for you anytime, anywhere.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutUs;
