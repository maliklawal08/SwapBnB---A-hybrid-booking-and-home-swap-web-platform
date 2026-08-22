import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import Navigation from "./components/Navigation"
import Footer from "./components/Footer"
import HomePage from "./pages/HomePage"
import SearchPage from "./pages/SearchPage"
import LoginPage from "./pages/LoginPage"
import SignupPage from "./pages/SignupPage"
import PropertyDetailsPage from "./pages/PropertyDetailsPage"
import MyPropertiesPage from "./pages/MyPropertiesPage"
import NewPropertyPage from "./pages/NewPropertyPage"
import EditPropertyPage from "./pages/EditPropertyPage"
import BookingsPage from "./pages/BookingsPage"
import NewBookingPage from "./pages/NewBookingPage"
import SwapsPage from "./pages/SwapsPage"
import ProposeSwapPage from "./pages/ProposeSwapPage"
import SwapConfirmationPage from "./pages/SwapConfirmationPage"
import SwapDetailsPage from "./pages/SwapDetailsPage"
import MessagesPage from "./pages/MessagesPage"
import ReviewsPage from "./pages/ReviewsPage"
import ProfilePage from "./pages/ProfilePage"
import AdminDashboardPage from "./pages/AdminDashboardPage"
import AdminListingsPage from "./pages/AdminListingsPage"
import AdminUsersPage from "./pages/AdminUsersPage"
import AdminBookingsPage from "./pages/AdminBookingsPage"
import AdminTransactionsPage from "./pages/AdminTransactionsPage"
import AdminSwapsPage from "./pages/AdminSwapsPage"
import { AuthProvider } from "./hooks/useAuth"

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="flex flex-col min-h-screen">
          <Navigation />
          <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/properties/:id" element={<PropertyDetailsPage />} />
            <Route path="/properties/:id/edit" element={<EditPropertyPage />} />
            <Route path="/my-properties" element={<MyPropertiesPage />} />
            <Route path="/properties/new" element={<NewPropertyPage />} />
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/bookings/new" element={<NewBookingPage />} />
            <Route path="/swaps" element={<SwapsPage />} />
            <Route path="/swaps/confirmation" element={<SwapConfirmationPage />} />
            <Route path="/swaps/:id" element={<SwapDetailsPage />} />
            <Route path="/swaps/propose" element={<ProposeSwapPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/listings" element={<AdminListingsPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/bookings" element={<AdminBookingsPage />} />
            <Route path="/admin/transactions" element={<AdminTransactionsPage />} />
            <Route path="/admin/swaps" element={<AdminSwapsPage />} />
          </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </Router>
  )
}
