import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaUsers, FaStore, FaBuilding, FaCalendarCheck, FaClock, FaChartLine,
  FaTags, FaSignOutAlt, FaCheck, FaTimes, FaBan, FaTrash, FaEdit,
  FaPlus, FaHome, FaChartBar, FaRupeeSign, FaEye, FaEnvelopeOpenText
} from "react-icons/fa";
import { FaComments } from "react-icons/fa";
import LiveChatPanel from "../LiveChat/LiveChatPanel";

const API_URL = "http://127.0.0.1:3001/api/admin";

// ==================== MAIN DASHBOARD ====================
const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const getToken = () => sessionStorage.getItem("token");
  const user = JSON.parse(sessionStorage.getItem("user") || "{}");

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_URL}/stats`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/login");
  };

  const menuItems = [
    { id: "overview", label: "Dashboard", icon: FaChartLine },
    { id: "users", label: "Users", icon: FaUsers },
    { id: "vendors", label: "Vendors", icon: FaStore },
    { id: "vendor-applications", label: "Vendor Applications", icon: FaStore },
    { id: "venues", label: "Venues", icon: FaBuilding },
    { id: "categories", label: "Categories", icon: FaTags },
    { id: "bookings", label: "Bookings", icon: FaCalendarCheck },
    { id: "messages", label: "Messages", icon: FaComments },
    { id: "contact-messages", label: "Contact Us", icon: FaEnvelopeOpenText },
    { id: "reports", label: "Reports", icon: FaChartBar },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-gradient-to-b from-slate-900 to-slate-800 text-white fixed h-full shadow-xl">
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-10">
            <div className="w-11 h-11 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-xl">L</span>
            </div>
            <div>
              <span className="text-xl font-bold block">Lumina</span>
              <span className="text-xs text-slate-400">Admin Panel</span>
            </div>
          </div>

          <nav className="space-y-1">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                  activeTab === item.id
                    ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg"
                    : "text-slate-400 hover:bg-slate-700/50 hover:text-white"
                }`}
              >
                <item.icon size={18} />
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="absolute bottom-0 w-full p-4 border-t border-slate-700">
          <div className="px-4 py-3 mb-2 bg-slate-700/30 rounded-xl">
            <p className="text-sm text-slate-400">Logged in as</p>
            <p className="font-semibold text-white truncate">{user.name || user.email}</p>
          </div>
          <button
            onClick={() => navigate("/")}
            className="w-full flex items-center space-x-3 px-4 py-3 text-slate-400 hover:bg-slate-700/50 hover:text-white rounded-xl transition-all mb-1"
          >
            <FaHome size={16} />
            <span>Back to Site</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 text-red-400 hover:bg-red-500/20 hover:text-red-300 rounded-xl transition-all"
          >
            <FaSignOutAlt size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-7xl mx-auto">
          {activeTab === "overview" && <OverviewSection stats={stats} loading={loading} />}
          {activeTab === "users" && <UsersSection />}
          {activeTab === "vendors" && <VendorsSection />}
          {activeTab === "vendor-applications" && <VendorApplicationsSection />}
          {activeTab === "venues" && <VenuesSection />}
          {activeTab === "categories" && <CategoriesSection />}
          {activeTab === "bookings" && <BookingsSection />}
          {activeTab === "messages" && <AdminMessagesPanel currentUser={user} />}
          {activeTab === "contact-messages" && <ContactMessagesSection />}
          {activeTab === "reports" && <ReportsSection />}
        </div>
      </main>
    </div>
  );
};

// ==================== ADMIN MESSAGES (LIVE CHAT) ====================
const AdminMessagesPanel = ({ currentUser }) => {
  // Same API as global support widget (SupportThread / SupportMessage)
  const API_SUPPORT = "/api/support";
  const getToken = () => sessionStorage.getItem("token");

  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedThreadId, setSelectedThreadId] = useState(null);

  const fetchThreads = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await fetch(`${API_SUPPORT}/threads`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to load chat threads");

      const list = Array.isArray(data?.threads) ? data.threads : [];
      setThreads(list);

      setSelectedThreadId((prev) => {
        if (list.length === 0) return null;
        if (prev && list.some((th) => String(th._id) === String(prev))) return prev;
        return list[0]._id;
      });
    } catch (e) {
      console.error("fetchThreads error:", e);
      setThreads([]);
      setSelectedThreadId(null);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchThreads(false);
    const t = setInterval(() => fetchThreads(true), 8000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-slate-800">Support threads</h2>
          <span className="text-xs text-slate-500">{threads.length} total</span>
        </div>

        {loading ? (
          <div className="py-6 text-center text-slate-500 text-sm">Loading…</div>
        ) : threads.length === 0 ? (
          <div className="py-6 text-center text-slate-500 text-sm">
            No support conversations yet. When users open the support chat and send a message, it will show here.
          </div>
        ) : (
          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {threads.map((t) => {
              const active = String(t._id) === String(selectedThreadId);
              const buyerName = t?.user?.name || t?.user?.email || "User";
              const preview = t?.latestMessage?.text || "No messages yet";
              return (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => setSelectedThreadId(t._id)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    active
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <div className="font-semibold text-slate-800">Support</div>
                  <div className="text-sm text-slate-500">{buyerName}</div>
                  <div className="mt-1 text-sm text-slate-600 truncate">{preview}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="lg:col-span-2">
        {selectedThreadId ? (
          <LiveChatPanel threadId={selectedThreadId} currentUser={currentUser} variant="support" />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 p-6 text-slate-600">
            Select a chat thread to start messaging.
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== OVERVIEW SECTION ====================
const OverviewSection = ({ stats, loading }) => {
  if (loading) return <LoadingSpinner />;

  const statCards = [
    { label: "Total Users", value: stats?.totalUsers || 0, icon: FaUsers, color: "from-blue-500 to-blue-600", bg: "bg-blue-50" },
    { label: "Total Vendors", value: stats?.totalVendors || 0, icon: FaStore, color: "from-emerald-500 to-emerald-600", bg: "bg-emerald-50" },
    { label: "Total Venues", value: stats?.totalVenues || 0, icon: FaBuilding, color: "from-violet-500 to-violet-600", bg: "bg-violet-50" },
    { label: "Total Bookings", value: stats?.totalBookings || 0, icon: FaCalendarCheck, color: "from-amber-500 to-amber-600", bg: "bg-amber-50" },
    { label: "Pending Approvals", value: stats?.pendingVerifications || 0, icon: FaClock, color: "from-rose-500 to-rose-600", bg: "bg-rose-50" },
    { label: "Total Revenue", value: `Rs. ${(stats?.totalRevenue || 0).toLocaleString()}`, icon: FaRupeeSign, color: "from-teal-500 to-teal-600", bg: "bg-teal-50" },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">Dashboard Overview</h1>
        <p className="text-slate-500 mt-1">Welcome back! Here's what's happening.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
                <p className="text-3xl font-bold text-slate-800 mt-2">{stat.value}</p>
              </div>
              <div className={`${stat.bg} p-4 rounded-2xl`}>
                <stat.icon className={`text-2xl bg-gradient-to-r ${stat.color} bg-clip-text text-transparent`} style={{color: stat.color.includes('blue') ? '#3b82f6' : stat.color.includes('emerald') ? '#10b981' : stat.color.includes('violet') ? '#8b5cf6' : stat.color.includes('amber') ? '#f59e0b' : stat.color.includes('rose') ? '#f43f5e' : '#14b8a6'}} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Bookings */}
      <div className="bg-white rounded-2xl shadow-sm p-6 border border-slate-100">
        <h2 className="text-xl font-bold text-slate-800 mb-4">Recent Bookings</h2>
        {stats?.recentBookings?.length > 0 ? (
          <div className="space-y-3">
            {stats.recentBookings.map((booking, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                <div>
                  <p className="font-semibold text-slate-800">{booking.venue?.name || "N/A"}</p>
                  <p className="text-sm text-slate-500">{booking.user?.name || "Guest"}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-emerald-600">Rs. {booking.totalAmount?.toLocaleString()}</p>
                  <StatusBadge status={booking.status} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-500 text-center py-8">No recent bookings</p>
        )}
      </div>
    </div>
  );
};

// ==================== USERS SECTION ====================
const UsersSection = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const getToken = () => sessionStorage.getItem("token");

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API_URL}/users`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (res.ok) setUsers(await res.json());
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  const handleBlock = async (userId) => {
    await fetch(`${API_URL}/users/${userId}/block`, { method: "PATCH", headers: { Authorization: `Bearer ${getToken()}` } });
    fetchUsers();
  };

  const handleDelete = async (userId) => {
    if (!confirm("Delete this user?")) return;
    await fetch(`${API_URL}/users/${userId}`, { method: "DELETE", headers: { Authorization: `Bearer ${getToken()}` } });
    fetchUsers();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">User Management</h1>
        <p className="text-slate-500 mt-1">Manage all registered users</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {["User", "Email", "Phone", "Status", "Joined", "Actions"].map(h => (
                <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-slate-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.length === 0 ? (
              <tr><td colSpan="6" className="px-6 py-12 text-center text-slate-500">No users found</td></tr>
            ) : users.map((user) => (
              <tr key={user._id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-violet-500 rounded-full flex items-center justify-center text-white font-bold">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                    <span className="ml-3 font-medium text-slate-800">{user.name}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-slate-600">{user.email}</td>
                <td className="px-6 py-4 text-slate-600">{user.phone || "—"}</td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${user.isBlocked ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"}`}>
                    {user.isBlocked ? "Blocked" : "Active"}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-600">{new Date(user.createdAt).toLocaleDateString()}</td>
                <td className="px-6 py-4">
                  <div className="flex space-x-2">
                    <button onClick={() => handleBlock(user._id)} className={`p-2 rounded-lg transition-colors ${user.isBlocked ? "bg-emerald-100 text-emerald-600 hover:bg-emerald-200" : "bg-amber-100 text-amber-600 hover:bg-amber-200"}`} title={user.isBlocked ? "Unblock" : "Block"}>
                      <FaBan size={14} />
                    </button>
                    <button onClick={() => handleDelete(user._id)} className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition-colors" title="Delete">
                      <FaTrash size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==================== VENDORS SECTION ====================
const VendorsSection = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const getToken = () => sessionStorage.getItem("token");

  useEffect(() => { fetchVendors(); }, []);

  const fetchVendors = async () => {
    try {
      const res = await fetch(`${API_URL}/vendors`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (res.ok) setVendors(await res.json());
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  const updateStatus = async (vendorId, status) => {
    await fetch(`${API_URL}/vendors/${vendorId}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchVendors();
  };

  const filtered = vendors.filter(v => filter === "all" || v.vendorInfo?.verificationStatus === filter);

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Vendor Management</h1>
          <p className="text-slate-500 mt-1">Verify and manage venue owners</p>
        </div>
        <div className="flex gap-2">
          {["all", "pending", "approved", "rejected", "suspended"].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === f ? "bg-slate-800 text-white" : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"}`}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {["Vendor", "Business", "Phone", "Documents", "Status", "Actions"].map(h => (
                <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-slate-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr><td colSpan="6" className="px-6 py-12 text-center text-slate-500">No vendors found</td></tr>
            ) : filtered.map((vendor) => (
              <tr key={vendor._id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-full flex items-center justify-center text-white font-bold">
                      {vendor.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="ml-3">
                      <p className="font-medium text-slate-800">{vendor.name}</p>
                      <p className="text-sm text-slate-500">{vendor.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <p className="text-slate-800">{vendor.vendorInfo?.businessName || "—"}</p>
                  <p className="text-sm text-slate-500">{vendor.vendorInfo?.businessAddress || ""}</p>
                </td>
                <td className="px-6 py-4 text-slate-600">{vendor.phone || "—"}</td>
                <td className="px-6 py-4 text-slate-600">{vendor.vendorInfo?.documents?.length || 0} files</td>
                <td className="px-6 py-4"><StatusBadge status={vendor.vendorInfo?.verificationStatus || "pending"} /></td>
                <td className="px-6 py-4">
                  <div className="flex space-x-2">
                    {vendor.vendorInfo?.verificationStatus === "pending" && (
                      <>
                        <button onClick={() => updateStatus(vendor._id, "approved")} className="p-2 rounded-lg bg-emerald-100 text-emerald-600 hover:bg-emerald-200" title="Approve"><FaCheck size={14} /></button>
                        <button onClick={() => updateStatus(vendor._id, "rejected")} className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200" title="Reject"><FaTimes size={14} /></button>
                      </>
                    )}
                    {vendor.vendorInfo?.verificationStatus === "approved" && (
                      <button onClick={() => updateStatus(vendor._id, "suspended")} className="p-2 rounded-lg bg-amber-100 text-amber-600 hover:bg-amber-200" title="Suspend"><FaBan size={14} /></button>
                    )}
                    {vendor.vendorInfo?.verificationStatus === "suspended" && (
                      <button onClick={() => updateStatus(vendor._id, "approved")} className="p-2 rounded-lg bg-emerald-100 text-emerald-600 hover:bg-emerald-200" title="Reactivate"><FaCheck size={14} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const UPLOADS_BASE = "http://127.0.0.1:3001/uploads";

// ==================== VENDOR APPLICATIONS SECTION ====================
const VendorApplicationsSection = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(null);
  const getToken = () => sessionStorage.getItem("token");

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const res = await fetch(`${API_URL}/vendor-applications`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) setApplications(await res.json());
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (applicationId) => {
    setActing(applicationId);
    try {
      const res = await fetch(`${API_URL}/vendor-applications/${applicationId}/approve`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Failed to approve");
      fetchApplications();
    } catch (err) {
      alert(err?.message || "Failed to approve");
    } finally {
      setActing(null);
    }
  };

  const handleReject = async (applicationId) => {
    if (!confirm("Reject this application?")) return;
    setActing(applicationId);
    try {
      const res = await fetch(`${API_URL}/vendor-applications/${applicationId}/reject`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Failed to reject");
      fetchApplications();
    } catch (err) {
      alert(err?.message || "Failed to reject");
    } finally {
      setActing(null);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">Vendor Applications</h1>
        <p className="text-slate-500 mt-1">Review and approve or reject vendor registration applications</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {["Vendor Name", "Hotel/Venue", "ID Number", "Document", "Status", "Submitted", "Actions"].map((h) => (
                  <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-slate-600 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    No vendor applications found
                  </td>
                </tr>
              ) : (
                applications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-800">{app.fullName}</p>
                      {app.userId?.email && (
                        <p className="text-sm text-slate-500">{app.userId.email}</p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-700">{app.hotelOrVenueName}</td>
                    <td className="px-6 py-4 text-slate-600 font-mono text-sm">{app.idNumber}</td>
                    <td className="px-6 py-4">
                      {app.documentImagePath ? (
                        <a
                          href={`${UPLOADS_BASE}/${app.documentImagePath}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block"
                        >
                          <img
                            src={`${UPLOADS_BASE}/${app.documentImagePath}`}
                            alt="Document"
                            className="h-14 w-20 object-cover rounded-lg border border-slate-200 hover:opacity-90"
                          />
                        </a>
                      ) : (
                        <span className="text-slate-400 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-sm">
                      {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-6 py-4">
                      {app.status === "pending" && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleApprove(app._id)}
                            disabled={acting === app._id}
                            className="p-2 rounded-lg bg-emerald-100 text-emerald-600 hover:bg-emerald-200 disabled:opacity-60 transition-colors"
                            title="Approve"
                          >
                            <FaCheck size={14} />
                          </button>
                          <button
                            onClick={() => handleReject(app._id)}
                            disabled={acting === app._id}
                            className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 disabled:opacity-60 transition-colors"
                            title="Reject"
                          >
                            <FaTimes size={14} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ==================== VENUES SECTION ====================
const VenuesSection = () => {
  const [venues, setVenues] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [createError, setCreateError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const ADMIN_IMAGE_SLOTS = 10;
  const [createForm, setCreateForm] = useState({
    name: "",
    description: "",
    address: "",
    city: "",
    vendor: "",
    capacity: "",
    pricePerDay: "",
    imageUrls: Array(10).fill(""),
    amenitiesCsv: "",
    contactPhone: "",
    contactEmail: "",
    mapLink: "",
    isApproved: true,
    isActive: true,
  });
  const getToken = () => sessionStorage.getItem("token");

  useEffect(() => { fetchVenues(); }, []);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_URL}/vendors`, { headers: { Authorization: `Bearer ${getToken()}` } });
        if (res.ok) setVendors(await res.json());
      } catch (e) { console.error(e); }
    };
    load();
  }, []);

  const fetchVenues = async () => {
    try {
      const res = await fetch(`${API_URL}/venues`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (res.ok) setVenues(await res.json());
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  const handleApprove = async (venueId, isApproved) => {
    await fetch(`${API_URL}/venues/${venueId}/approve`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ isApproved }),
    });
    fetchVenues();
  };

  const toggleStatus = async (venueId) => {
    await fetch(`${API_URL}/venues/${venueId}/status`, { method: "PATCH", headers: { Authorization: `Bearer ${getToken()}` } });
    fetchVenues();
  };

  const handleDelete = async (venueId) => {
    if (!confirm("Delete this venue?")) return;
    const res = await fetch(`${API_URL}/venues/${venueId}`, { method: "DELETE", headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) { const d = await res.json(); alert(d.message); }
    else fetchVenues();
  };

  const openCreate = () => {
    setShowCreate(true);
    setCreateError("");
    setCreateForm((prev) => ({ ...prev, vendor: prev.vendor || "", imageUrls: prev.imageUrls || Array(10).fill("") }));
  };

  const submitCreate = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    setCreateError("");
    try {
      const token = getToken();
      const url = new URL(`${API_URL}/venues`);

      if (!token) {
        throw new Error("You are not logged in (missing token). Please login again.");
      }
      if (!createForm.vendor) {
        throw new Error("Please select a vendor. If none exist, approve a vendor application first.");
      }

      const images = (createForm.imageUrls || [])
        .map((s) => (s && String(s).trim()) || "")
        .filter(Boolean);
      const amenities = createForm.amenitiesCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        name: createForm.name,
        description: createForm.description,
        address: createForm.address,
        city: createForm.city,
        vendor: createForm.vendor,
        capacity: createForm.capacity,
        pricePerDay: createForm.pricePerDay,
        images,
        amenities,
        contactPhone: createForm.contactPhone,
        contactEmail: createForm.contactEmail,
        mapLink: (createForm.mapLink || "").trim(),
        isApproved: createForm.isApproved,
        isActive: createForm.isActive,
      };

      const res = await fetch(url.toString(), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Failed to create venue");

      setShowCreate(false);
      setCreateForm({
        name: "",
        description: "",
        address: "",
        city: "",
        vendor: "",
        capacity: "",
        pricePerDay: "",
        imageUrls: Array(10).fill(""),
        amenitiesCsv: "",
        contactPhone: "",
        contactEmail: "",
        mapLink: "",
        isApproved: true,
        isActive: true,
      });
      fetchVenues();
    } catch (err) {
      setCreateError(err?.message || "Failed to create venue");
    } finally {
      setIsCreating(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Venue Management</h1>
          <p className="text-slate-500 mt-1">Monitor and manage all venues</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-5 py-3 bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-colors font-semibold"
        >
          <FaPlus size={14} /> Add Venue
        </button>
      </div>

      {/* Create Venue Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl shadow-2xl">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Add Venue</h2>
                <p className="text-sm text-slate-500">This venue will be visible on the website when Approved + Active.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-3 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            {createError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {createError}
              </div>
            )}

            <form onSubmit={submitCreate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                  <input
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Vendor *</label>
                  <select
                    value={createForm.vendor}
                    onChange={(e) => setCreateForm({ ...createForm, vendor: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  >
                    <option value="">Select vendor</option>
                    {vendors.map((v) => (
                      <option key={v._id} value={v._id}>
                        {v.name || v.email} {v.vendorInfo?.businessName ? `(${v.vendorInfo.businessName})` : ""}
                      </option>
                    ))}
                  </select>
                  {vendors.length === 0 && (
                    <p className="mt-1 text-xs text-amber-600">No vendors yet. Approve a vendor application first.</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">City *</label>
                  <input
                    value={createForm.city}
                    onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Address *</label>
                  <input
                    value={createForm.address}
                    onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                  <textarea
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    rows="3"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Capacity *</label>
                  <input
                    type="number"
                    min="1"
                    value={createForm.capacity}
                    onChange={(e) => setCreateForm({ ...createForm, capacity: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Price/Day (Rs.) *</label>
                  <input
                    type="number"
                    min="0"
                    value={createForm.pricePerDay}
                    onChange={(e) => setCreateForm({ ...createForm, pricePerDay: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">More photos (up to 10 image URLs)</label>
                  <div className="space-y-2">
                    {(createForm.imageUrls || Array(10).fill("")).slice(0, ADMIN_IMAGE_SLOTS).map((url, i) => (
                      <input
                        key={i}
                        type="text"
                        value={url}
                        onChange={(e) => {
                          const next = [...(createForm.imageUrls || Array(10).fill(""))];
                          next[i] = e.target.value;
                          setCreateForm({ ...createForm, imageUrls: next });
                        }}
                        className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none text-sm"
                        placeholder={`Photo ${i + 1} (image URL)`}
                      />
                    ))}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Amenities (comma separated)</label>
                  <input
                    value={createForm.amenitiesCsv}
                    onChange={(e) => setCreateForm({ ...createForm, amenitiesCsv: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    placeholder="Parking, WiFi, Catering"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact phone</label>
                  <input
                    value={createForm.contactPhone}
                    onChange={(e) => setCreateForm({ ...createForm, contactPhone: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Contact email</label>
                  <input
                    type="email"
                    value={createForm.contactEmail}
                    onChange={(e) => setCreateForm({ ...createForm, contactEmail: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Map link (Google Maps)</label>
                  <input
                    type="text"
                    value={createForm.mapLink}
                    onChange={(e) => setCreateForm({ ...createForm, mapLink: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none"
                    placeholder="Paste Google Maps link or embed URL (Share → Embed a map)"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <input
                    id="venueApproved"
                    type="checkbox"
                    checked={createForm.isApproved}
                    onChange={(e) => setCreateForm({ ...createForm, isApproved: e.target.checked })}
                  />
                  <label htmlFor="venueApproved" className="text-sm font-medium text-slate-700">Approved (show on website)</label>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    id="venueActive"
                    type="checkbox"
                    checked={createForm.isActive}
                    onChange={(e) => setCreateForm({ ...createForm, isActive: e.target.checked })}
                  />
                  <label htmlFor="venueActive" className="text-sm font-medium text-slate-700">Active</label>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="flex-1 py-3 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex-1 py-3 bg-slate-800 text-white rounded-xl hover:bg-slate-700 font-semibold disabled:opacity-60"
                >
                  {isCreating ? "Creating..." : "Create Venue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {venues.length === 0 ? (
          <div className="col-span-full text-center py-16 text-slate-500">No venues found</div>
        ) : venues.map((venue) => (
          <div key={venue._id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-xl transition-all duration-300">
            <div className="h-48 bg-gradient-to-br from-slate-700 to-slate-800 relative">
              {venue.images?.[0] ? (
                <img src={venue.images[0]} alt={venue.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white"><FaBuilding size={48} /></div>
              )}
              <div className="absolute top-3 right-3 flex gap-2">
                <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${venue.isApproved ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"}`}>
                  {venue.isApproved ? "Approved" : "Pending"}
                </span>
                <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${venue.isActive ? "bg-blue-500 text-white" : "bg-slate-500 text-white"}`}>
                  {venue.isActive ? "Active" : "Inactive"}
                </span>
              </div>
            </div>
            <div className="p-5">
              <h3 className="font-bold text-slate-800 text-lg">{venue.name}</h3>
              <p className="text-slate-500 text-sm">{venue.city}</p>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-slate-600">Capacity: {venue.capacity}</span>
                <span className="font-bold text-emerald-600">Rs. {venue.pricePerDay?.toLocaleString()}/day</span>
              </div>
              <div className="mt-2 text-sm text-slate-500">
                <p>Category: {venue.category?.name || "—"}</p>
                <p>Vendor: {venue.vendor?.name || "—"}</p>
              </div>
              <div className="mt-4 flex gap-2">
                {!venue.isApproved && (
                  <button onClick={() => handleApprove(venue._id, true)} className="flex-1 py-2 bg-emerald-100 text-emerald-600 rounded-xl text-sm font-semibold hover:bg-emerald-200 transition-colors">Approve</button>
                )}
                <button onClick={() => toggleStatus(venue._id)} className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors ${venue.isActive ? "bg-amber-100 text-amber-600 hover:bg-amber-200" : "bg-blue-100 text-blue-600 hover:bg-blue-200"}`}>
                  {venue.isActive ? "Deactivate" : "Activate"}
                </button>
                <button onClick={() => handleDelete(venue._id)} className="p-2 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-colors"><FaTrash size={14} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==================== CATEGORIES SECTION ====================
const CategoriesSection = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({ name: "", description: "", icon: "" });
  const getToken = () => sessionStorage.getItem("token");

  useEffect(() => { fetchCategories(); }, []);

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_URL}/categories`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (res.ok) setCategories(await res.json());
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = editing ? `${API_URL}/categories/${editing._id}` : `${API_URL}/categories`;
    const method = editing ? "PUT" : "POST";
    await fetch(url, { method, headers: { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" }, body: JSON.stringify(formData) });
    setShowForm(false); setEditing(null); setFormData({ name: "", description: "", icon: "" });
    fetchCategories();
  };

  const handleEdit = (cat) => { setEditing(cat); setFormData({ name: cat.name, description: cat.description || "", icon: cat.icon || "" }); setShowForm(true); };

  const handleDelete = async (id) => {
    if (!confirm("Delete this category?")) return;
    const res = await fetch(`${API_URL}/categories/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) { const d = await res.json(); alert(d.message); }
    else fetchCategories();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Category Management</h1>
          <p className="text-slate-500 mt-1">Organize venues by categories</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditing(null); setFormData({ name: "", description: "", icon: "" }); }} className="flex items-center gap-2 px-5 py-3 bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-colors font-semibold">
          <FaPlus size={14} /> Add Category
        </button>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold text-slate-800 mb-4">{editing ? "Edit Category" : "Add Category"}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none" rows="3" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Icon (emoji)</label>
                <input type="text" value={formData.icon} onChange={(e) => setFormData({ ...formData, icon: e.target.value })} className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-slate-400 focus:outline-none" placeholder="🏨" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => { setShowForm(false); setEditing(null); }} className="flex-1 py-3 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-semibold">Cancel</button>
                <button type="submit" className="flex-1 py-3 bg-slate-800 text-white rounded-xl hover:bg-slate-700 font-semibold">{editing ? "Update" : "Create"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.length === 0 ? (
          <div className="col-span-full text-center py-16 text-slate-500">No categories found. Add your first!</div>
        ) : categories.map((cat) => (
          <div key={cat._id} className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 hover:shadow-lg transition-all">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-4xl">{cat.icon || "📁"}</span>
                <h3 className="font-bold text-slate-800 text-lg mt-3">{cat.name}</h3>
                <p className="text-slate-500 text-sm mt-1">{cat.description || "No description"}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${cat.isActive ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-600"}`}>
                {cat.isActive ? "Active" : "Inactive"}
              </span>
            </div>
            <div className="mt-5 flex gap-2">
              <button onClick={() => handleEdit(cat)} className="flex-1 py-2 bg-blue-100 text-blue-600 rounded-xl text-sm font-semibold hover:bg-blue-200 flex items-center justify-center gap-1"><FaEdit size={12} /> Edit</button>
              <button onClick={() => handleDelete(cat._id)} className="flex-1 py-2 bg-red-100 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-200 flex items-center justify-center gap-1"><FaTrash size={12} /> Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ==================== BOOKINGS SECTION ====================
const BookingsSection = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const getToken = () => sessionStorage.getItem("token");

  useEffect(() => { fetchBookings(); }, []);

  const fetchBookings = async () => {
    try {
      const res = await fetch(`${API_URL}/bookings`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (res.ok) setBookings(await res.json());
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  const updateStatus = async (bookingId, status) => {
    await fetch(`${API_URL}/bookings/${bookingId}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchBookings();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">Booking Management</h1>
        <p className="text-slate-500 mt-1">View and manage all bookings</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {["Venue", "Customer", "Event Date", "Guests", "Menu", "Food Cost", "Amount", "Status", "Actions"].map(h => (
                <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-slate-600">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.length === 0 ? (
              <tr><td colSpan="9" className="px-6 py-12 text-center text-slate-500">No bookings found</td></tr>
            ) : bookings.map((booking) => (
              <tr key={booking._id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-800">{booking.venue?.name || "—"}</td>
                <td className="px-6 py-4">
                  <p className="text-slate-800">{booking.contactName}</p>
                  <p className="text-sm text-slate-500">{booking.user?.email}</p>
                </td>
                <td className="px-6 py-4 text-slate-600">{new Date(booking.eventDate).toLocaleDateString()}</td>
                <td className="px-6 py-4 text-slate-600">{booking.guestCount ?? "—"}</td>
                <td className="px-6 py-4 text-slate-600">{booking.selectedMenu || "—"}</td>
                <td className="px-6 py-4 text-slate-600">{booking.totalFoodCost != null ? `Rs. ${Number(booking.totalFoodCost).toLocaleString()}` : "—"}</td>
                <td className="px-6 py-4 font-bold text-emerald-600">Rs. {booking.totalAmount?.toLocaleString()}</td>
                <td className="px-6 py-4"><StatusBadge status={booking.status} /></td>
                <td className="px-6 py-4">
                  <select value={booking.status} onChange={(e) => updateStatus(booking._id, e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none">
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==================== REPORTS SECTION ====================
const ReportsSection = () => {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const getToken = () => sessionStorage.getItem("token");

  useEffect(() => { fetchReports(); }, []);

  const fetchReports = async () => {
    try {
      const res = await fetch(`${API_URL}/reports`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (res.ok) setReports(await res.json());
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  if (loading) return <LoadingSpinner />;

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">Reports & Analytics</h1>
        <p className="text-slate-500 mt-1">Platform statistics and insights</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bookings by Status */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h3 className="font-bold text-slate-800 text-lg mb-4">Bookings by Status</h3>
          <div className="space-y-3">
            {reports?.bookingsByStatus?.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <StatusBadge status={item._id} />
                <span className="font-bold text-slate-800">{item.count}</span>
              </div>
            )) || <p className="text-slate-500">No data</p>}
          </div>
        </div>

        {/* Users by Role */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h3 className="font-bold text-slate-800 text-lg mb-4">Users by Role</h3>
          <div className="space-y-3">
            {reports?.usersByRole?.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <span className="capitalize font-medium text-slate-700">{item._id}</span>
                <span className="font-bold text-slate-800">{item.count}</span>
              </div>
            )) || <p className="text-slate-500">No data</p>}
          </div>
        </div>

        {/* Monthly Revenue */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 lg:col-span-2">
          <h3 className="font-bold text-slate-800 text-lg mb-4">Monthly Bookings & Revenue</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {reports?.monthlyBookings?.map((item, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-xl text-center">
                <p className="text-sm text-slate-500">{months[item._id - 1]}</p>
                <p className="font-bold text-slate-800 text-xl">{item.count}</p>
                <p className="text-xs text-emerald-600">Rs. {item.revenue?.toLocaleString()}</p>
              </div>
            )) || <p className="text-slate-500 col-span-full text-center">No data</p>}
          </div>
        </div>

        {/* Top Venues */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 lg:col-span-2">
          <h3 className="font-bold text-slate-800 text-lg mb-4">Top Performing Venues</h3>
          <div className="space-y-3">
            {reports?.topVenues?.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center text-white font-bold">{idx + 1}</span>
                  <span className="font-medium text-slate-800">{item.name}</span>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-800">{item.bookings} bookings</p>
                  <p className="text-sm text-emerald-600">Rs. {item.revenue?.toLocaleString()}</p>
                </div>
              </div>
            )) || <p className="text-slate-500">No data</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== CONTACT MESSAGES SECTION ====================
const ContactMessagesSection = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const getToken = () => sessionStorage.getItem("token");

  useEffect(() => { fetchMessages(); }, []);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`${API_URL}/contact-messages`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) setMessages(await res.json());
    } catch (error) {
      console.error("Error fetching contact messages:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">Contact Us Messages</h1>
        <p className="text-slate-500 mt-1">Messages submitted from the Contact Us page</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {["Name", "Email", "Message", "Received"].map((h) => (
                <th key={h} className="px-6 py-4 text-left text-sm font-semibold text-slate-600">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {messages.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-12 text-center text-slate-500">
                  No contact messages yet
                </td>
              </tr>
            ) : (
              messages.map((msg) => (
                <tr key={msg._id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-teal-500 rounded-full flex items-center justify-center text-white font-bold">
                        {msg.name?.charAt(0).toUpperCase()}
                      </div>
                      <span className="ml-3 font-medium text-slate-800">{msg.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{msg.email}</td>
                  <td className="px-6 py-4 text-slate-600 max-w-md">
                    <p className="line-clamp-3 whitespace-pre-wrap">{msg.message}</p>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-sm whitespace-nowrap">
                    {new Date(msg.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ==================== HELPER COMPONENTS ====================
const LoadingSpinner = () => (
  <div className="flex items-center justify-center h-64">
    <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-emerald-500"></div>
  </div>
);

const StatusBadge = ({ status }) => {
  const colors = {
    pending: "bg-amber-100 text-amber-700",
    approved: "bg-emerald-100 text-emerald-700",
    rejected: "bg-red-100 text-red-700",
    suspended: "bg-orange-100 text-orange-700",
    confirmed: "bg-emerald-100 text-emerald-700",
    cancelled: "bg-red-100 text-red-700",
    completed: "bg-blue-100 text-blue-700",
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${colors[status] || "bg-slate-100 text-slate-700"}`}>
      {status?.charAt(0).toUpperCase() + status?.slice(1)}
    </span>
  );
};

export default AdminDashboard;
