import React, { useEffect, useState } from "react";
import { FaUsers, FaCalendarCheck, FaDollarSign, FaMapMarkerAlt } from "react-icons/fa";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

const AdminPanel = () => {
  const [dashboardData, setDashboardData] = useState({
    users: 0,
    bookings: 0,
    revenue: 0,
    venues: 0,
    trends: [],
    recentBookings: [],
  });

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await fetch("/api/dashboard"); // update with your actual endpoint
        const data = await res.json();
        setDashboardData(data);
      } catch (err) {
        console.error("Failed to fetch dashboard data", err);
      }
    };

    fetchDashboard();
  }, []);

  const chartData = {
    labels: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], // optional: dynamically change based on `trends`
    datasets: [
      {
        label: "Reservations",
        data: dashboardData.trends,
        borderColor: "#3b82f6",
        fill: false,
        tension: 0.3,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        display: false,
      },
    },
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      {/* Top bar */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <div className="text-gray-600">Welcome, Admin</div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard icon={<FaUsers className="text-blue-500 text-2xl mb-2" />} label="Total Users" value={dashboardData.users} />
        <StatCard icon={<FaCalendarCheck className="text-green-500 text-2xl mb-2" />} label="Bookings This Week" value={dashboardData.bookings} />
        <StatCard icon={<FaDollarSign className="text-yellow-500 text-2xl mb-2" />} label="Revenue" value={`$${dashboardData.revenue}`} />
        <StatCard icon={<FaMapMarkerAlt className="text-red-500 text-2xl mb-2" />} label="Venues" value={dashboardData.venues} />
      </div>

      {/* Chart & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow">
          <h3 className="text-xl font-semibold mb-4">Reservation Trends</h3>
          <Line data={chartData} options={chartOptions} />
        </div>

        <div className="bg-white p-6 rounded-2xl shadow">
          <h3 className="text-xl font-semibold mb-4">Recent Bookings</h3>
          <ul className="space-y-3">
            {dashboardData.recentBookings.map((booking, idx) => (
              <li key={idx} className="flex justify-between text-sm text-gray-600">
                <span>{booking.venue}</span>
                <span>{booking.time}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon, label, value }) => (
  <div className="bg-white rounded-2xl shadow p-6">
    {icon}
    <h2 className="text-lg font-semibold">{label}</h2>
    <p className="text-2xl font-bold">{value}</p>
  </div>
);

export default AdminPanel;
