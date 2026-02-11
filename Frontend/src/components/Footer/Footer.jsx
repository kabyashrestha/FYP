import { Link } from "react-router-dom";
import { FaFacebook, FaTwitter, FaInstagram, FaLinkedin, FaEnvelope, FaPhone } from "react-icons/fa";

const Footer = () => {
  return (
    <footer className="bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          {/* Brand Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="w-12 h-12 bg-gradient-to-br from-[#1E40AF] via-[#10B981] to-[#14B8A6] rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-2xl">L</span>
              </div>
              <span className="text-3xl font-bold bg-gradient-to-r from-[#1E40AF] to-[#10B981] bg-clip-text text-transparent">
                Lumina
              </span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed">
              Premium venue booking platform connecting you with exceptional spaces for your memorable events.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-[#14B8A6]">Quick Links</h3>
            <ul className="space-y-3">
              <li>
                <Link to="/" className="text-gray-400 hover:text-[#10B981] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/venue" className="text-gray-400 hover:text-[#10B981] transition-colors">
                  Venues
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-gray-400 hover:text-[#10B981] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-gray-400 hover:text-[#10B981] transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/vendor-register" className="text-gray-400 hover:text-[#10B981] transition-colors">
                  Be a Vendor
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-[#14B8A6]">Contact</h3>
            <ul className="space-y-3 text-gray-400 text-sm">
              <li className="flex items-center space-x-2">
                <FaEnvelope className="text-[#10B981]" />
                <span>info@lumina.com</span>
              </li>
              <li className="flex items-center space-x-2">
                <FaPhone className="text-[#10B981]" />
                <span>+977 015708624</span>
              </li>
            </ul>
          </div>

          {/* Social Media */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-[#14B8A6]">Follow Us</h3>
            <div className="flex space-x-4">
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-[#1E40AF] transition-colors group">
                <FaFacebook className="text-gray-400 group-hover:text-white" />
              </a>
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-[#1E40AF] transition-colors group">
                <FaTwitter className="text-gray-400 group-hover:text-white" />
              </a>
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-[#10B981] transition-colors group">
                <FaInstagram className="text-gray-400 group-hover:text-white" />
              </a>
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-[#14B8A6] transition-colors group">
                <FaLinkedin className="text-gray-400 group-hover:text-white" />
              </a>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-gray-700 mt-12 pt-8 text-center">
          <p className="text-gray-400 text-sm">
            &copy; {new Date().getFullYear()} <span className="text-[#10B981] font-semibold">Lumina</span>. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
