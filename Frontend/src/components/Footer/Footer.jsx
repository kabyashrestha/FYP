import { Link } from "react-router-dom";
import { FaFacebook, FaTwitter, FaInstagram, FaLinkedin, FaEnvelope, FaPhone } from "react-icons/fa";

const Footer = () => {
  return (
    <footer className="relative mt-12 overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white">
      <div className="pointer-events-none absolute -top-20 left-10 h-56 w-56 rounded-full bg-blue-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 right-10 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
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
            <p className="text-slate-300 text-sm leading-relaxed">
              Premium venue booking platform connecting you with exceptional spaces for your memorable events.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-emerald-300">Quick Links</h3>
            <ul className="space-y-3">
              <li>
                <Link to="/" className="text-slate-300 hover:text-emerald-300 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/venue" className="text-slate-300 hover:text-emerald-300 transition-colors">
                  Venues
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-slate-300 hover:text-emerald-300 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-slate-300 hover:text-emerald-300 transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/vendor-register" className="text-slate-300 hover:text-emerald-300 transition-colors">
                  Be a Vendor
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-emerald-300">Contact</h3>
            <ul className="space-y-3 text-slate-300 text-sm">
              <li className="flex items-center space-x-2">
                <FaEnvelope className="text-emerald-300" />
                <span>info@lumina.com</span>
              </li>
              <li className="flex items-center space-x-2">
                <FaPhone className="text-emerald-300" />
                <span>+977 015708624</span>
              </li>
            </ul>
          </div>

          {/* Social Media */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-emerald-300">Follow Us</h3>
            <div className="flex space-x-4">
              <a href="#" className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center hover:bg-[#1E40AF] transition-colors group">
                <FaFacebook className="text-slate-300 group-hover:text-white" />
              </a>
              <a href="#" className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center hover:bg-[#1E40AF] transition-colors group">
                <FaTwitter className="text-slate-300 group-hover:text-white" />
              </a>
              <a href="#" className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center hover:bg-[#10B981] transition-colors group">
                <FaInstagram className="text-slate-300 group-hover:text-white" />
              </a>
              <a href="#" className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center hover:bg-[#14B8A6] transition-colors group">
                <FaLinkedin className="text-slate-300 group-hover:text-white" />
              </a>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-white/15 mt-12 pt-8 text-center">
          <p className="text-slate-300 text-sm">
            &copy; {new Date().getFullYear()} <span className="text-[#10B981] font-semibold">Lumina</span>. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
