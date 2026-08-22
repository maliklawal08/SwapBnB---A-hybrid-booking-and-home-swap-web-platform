"use client";

import { useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { Link, useNavigate } from "react-router-dom";
import { Home, Calendar, MessageSquare, Star, Shuffle } from "lucide-react";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user?.role === "admin") {
      navigate("/admin", { replace: true });
    }
  }, [loading, user, navigate]);

  if (loading) return <div className="text-center py-12">Loading...</div>;
  if (!user) return <div className="text-center py-12">Please login first</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-12">
        <h1 className="text-3xl md:text-4xl font-bold mb-2">Welcome, {user.name}!</h1>
        <p className="text-gray-600">Manage your properties and bookings</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
        <Link
          to="/swaps"
          className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow flex items-center gap-4"
        >
          <Shuffle className="w-12 h-12 text-[#dc143c]" />
          <div>
            <h3 className="font-bold text-lg">Swaps</h3>
            <p className="text-gray-600 text-sm">Propose & manage swaps</p>
          </div>
        </Link>
        <Link
          to="/my-properties"
          className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow flex items-center gap-4"
        >
          <Home className="w-12 h-12 text-[#dc143c]" />
          <div>
            <h3 className="font-bold text-lg">My Properties</h3>
            <p className="text-gray-600 text-sm">Manage your listings</p>
          </div>
        </Link>

        <Link
          to="/bookings"
          className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow flex items-center gap-4"
        >
          <Calendar className="w-12 h-12 text-[#dc143c]" />
          <div>
            <h3 className="font-bold text-lg">Bookings</h3>
            <p className="text-gray-600 text-sm">View all bookings</p>
          </div>
        </Link>

        <Link
          to="/messages"
          className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow flex items-center gap-4"
        >
          <MessageSquare className="w-12 h-12 text-[#dc143c]" />
          <div>
            <h3 className="font-bold text-lg">Messages</h3>
            <p className="text-gray-600 text-sm">Your conversations</p>
          </div>
        </Link>

        <Link
          to="/reviews"
          className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow flex items-center gap-4"
        >
          <Star className="w-12 h-12 text-[#dc143c]" />
          <div>
            <h3 className="font-bold text-lg">Reviews</h3>
            <p className="text-gray-600 text-sm">Your ratings</p>
          </div>
        </Link>
      </div>

      <Link
        to="/properties/new"
        className="inline-block bg-[#dc143c] text-white px-8 py-3 rounded-lg hover:bg-red-700 font-semibold"
      >
        List a New Property
      </Link>
    </div>
  );
}
