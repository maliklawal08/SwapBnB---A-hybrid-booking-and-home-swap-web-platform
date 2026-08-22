import { NavLink } from "react-router-dom"

const tabs = [
  { to: "/admin", label: "Overview" },
  { to: "/admin/listings", label: "Listings" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/bookings", label: "Bookings" },
  { to: "/admin/transactions", label: "Transactions" },
  { to: "/admin/swaps", label: "Swaps" },
  { to: "/admin/reviews", label: "Reviews" },
]

export default function AdminTabs() {
  return (
    <nav className="flex flex-wrap gap-2 text-sm">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `px-3 py-1 rounded-full border transition ${isActive ? "bg-[#dc143c] text-white border-[#dc143c]" : "text-gray-600 border-gray-200 hover:border-gray-400"}`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
