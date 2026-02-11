import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import axios from "axios";

// Use relative URL so Vite proxy forwards to backend (avoids 404 when backend port differs)
const VENDOR_APPLY_URL = "/api/vendor/apply";

const VendorRegister = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [notification, setNotification] = useState({ type: null, message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    hotelOrVenueName: "",
    idNumber: "",
  });
  const [documentFile, setDocumentFile] = useState(null);
  const [documentPreview, setDocumentPreview] = useState(null);
  const [errors, setErrors] = useState({});

  const getToken = () => sessionStorage.getItem("token");
  const user = JSON.parse(sessionStorage.getItem("user") || "{}");

  const showNotify = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification({ type: null, message: "" }), 5000);
  };

  const validate = () => {
    const next = {};
    if (!form.fullName?.trim()) next.fullName = "Full name is required.";
    if (!form.hotelOrVenueName?.trim()) next.hotelOrVenueName = "Hotel or venue name is required.";
    if (!form.idNumber?.trim()) next.idNumber = "ID number (citizenship, license, or passport) is required.";
    if (!documentFile) next.document = "Please upload a document photo for verification.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setErrors((prev) => ({ ...prev, document: undefined }));
    if (!file) {
      setDocumentFile(null);
      setDocumentPreview(null);
      return;
    }
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setErrors((prev) => ({ ...prev, document: "Please upload a JPEG, PNG, or WebP image." }));
      setDocumentFile(null);
      setDocumentPreview(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, document: "File size must be under 5MB." }));
      setDocumentFile(null);
      setDocumentPreview(null);
      return;
    }
    setDocumentFile(file);
    try {
      const reader = new FileReader();
      reader.onload = () => setDocumentPreview(reader.result);
      reader.onerror = () => setDocumentPreview(null);
      reader.readAsDataURL(file);
    } catch {
      setDocumentPreview(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!getToken()) {
      showNotify("error", "Please log in to submit a vendor application.");
      navigate("/login", { state: { from: "/vendor-register" } });
      return;
    }
    if (!validate()) return;
    setSubmitting(true);
    setErrors({});
    try {
      const formData = new FormData();
      formData.append("fullName", form.fullName.trim());
      formData.append("hotelOrVenueName", form.hotelOrVenueName.trim());
      formData.append("idNumber", form.idNumber.trim());
      formData.append("document", documentFile);

      const { data } = await axios.post(VENDOR_APPLY_URL, formData, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
          // Do not set Content-Type; let axios set multipart/form-data with boundary
        },
      });

      showNotify("success", data?.message || "Application submitted successfully.");
      setForm({ fullName: "", hotelOrVenueName: "", idNumber: "" });
      setDocumentFile(null);
      setDocumentPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      const message =
        err?.response?.data?.message || err?.message || "Something went wrong.";
      showNotify("error", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-teal-50/30 py-12 px-4">
      <div className="max-w-xl mx-auto">
        {/* Notification */}
        {notification.message && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mb-6 rounded-xl p-4 text-sm font-medium ${
              notification.type === "success"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            {notification.message}
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden"
        >
          <div className="bg-gradient-to-r from-[#1E40AF] via-[#10B981] to-[#14B8A6] px-6 py-8 text-white">
            <h1 className="text-2xl md:text-3xl font-bold">Be a Vendor</h1>
            <p className="mt-2 text-white/90 text-sm">
              Register your hotel or venue on Lumina. Submit your details and ID document for verification.
            </p>
          </div>

          <div className="p-6 md:p-8">
            {!getToken() ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-amber-800 text-sm">
                You need to be logged in to submit a vendor application.{" "}
                <Link to="/login" state={{ from: "/vendor-register" }} className="font-semibold underline hover:no-underline">
                  Log in
                </Link>{" "}
                or{" "}
                <Link to="/register" className="font-semibold underline hover:no-underline">
                  Register
                </Link>
                .
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-5 mt-6" noValidate>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className={`w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-transparent ${
                    errors.fullName ? "border-red-400" : "border-slate-200"
                  }`}
                  placeholder="Your full legal name"
                />
                {errors.fullName && <p className="mt-1 text-sm text-red-600">{errors.fullName}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Hotel or Venue Name *</label>
                <input
                  type="text"
                  value={form.hotelOrVenueName}
                  onChange={(e) => setForm({ ...form, hotelOrVenueName: e.target.value })}
                  className={`w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-transparent ${
                    errors.hotelOrVenueName ? "border-red-400" : "border-slate-200"
                  }`}
                  placeholder="Business or venue name"
                />
                {errors.hotelOrVenueName && <p className="mt-1 text-sm text-red-600">{errors.hotelOrVenueName}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">ID Number *</label>
                <input
                  type="text"
                  value={form.idNumber}
                  onChange={(e) => setForm({ ...form, idNumber: e.target.value })}
                  className={`w-full px-4 py-3 rounded-xl border bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981] focus:border-transparent ${
                    errors.idNumber ? "border-red-400" : "border-slate-200"
                  }`}
                  placeholder="Citizenship, license, or passport number"
                />
                {errors.idNumber && <p className="mt-1 text-sm text-red-600">{errors.idNumber}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Document Photo *</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-100 file:text-slate-700 file:font-medium hover:file:bg-slate-200"
                />
                {errors.document && <p className="mt-1 text-sm text-red-600">{errors.document}</p>}
                {documentPreview && (
                  <div className="mt-3 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 inline-block">
                    <img src={documentPreview} alt="Document preview" className="max-h-48 object-contain" />
                  </div>
                )}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#10B981] to-[#14B8A6] text-white font-semibold shadow-md hover:shadow-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? "Submitting…" : "Submit Application"}
                </button>
                <Link
                  to="/venue"
                  className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 text-center transition"
                >
                  Browse Venues
                </Link>
              </div>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default VendorRegister;
