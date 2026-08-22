"use client";

import { Link, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../hooks/useAuth";

export default function Navigation() {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(
    null
  );
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current && menuRef.current.contains(target)) return;
      if (buttonRef.current && buttonRef.current.contains(target)) return;
      setDropdownOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdownOpen(false);
    };

    document.addEventListener("click", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((s) => s[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "";

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link
            to={ "/"}
            className="flex items-center gap-2"
          >
            <div className="w-8 h-8 bg-[#dc143c] rounded-lg flex items-center justify-center text-white font-bold">
              S
            </div>
            <span className="font-bold text-xl hidden sm:inline">Swapbnb</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <Link to="/search" className="text-gray-600 hover:text-gray-900">
              Search
            </Link>
            {user ? (
              <>
                {isAdmin ? (
                  <>
                    <Link
                      to="/admin"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Admin
                    </Link>
                    <Link
                      to="/admin/swaps"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Swaps
                    </Link>
                    <Link
                      to="/admin/bookings"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Bookings
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/my-properties"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      My Properties
                    </Link>
                    <Link
                      to="/swaps"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Swaps
                    </Link>
                    <Link
                      to="/bookings"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Bookings
                    </Link>
                  </>
                )}
                <div className="relative">
                  <button
                    ref={buttonRef}
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={dropdownOpen}
                    onClick={() => {
                      if (!dropdownOpen && buttonRef.current) {
                        const r = buttonRef.current.getBoundingClientRect();
                        // position menu below the button, align right edge
                        setMenuPos({
                          top: Math.round(r.bottom + window.scrollY),
                          left: Math.round(r.right - 192 + window.scrollX),
                        });
                      }
                      setDropdownOpen((s) => !s);
                    }}
                    className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-semibold text-gray-800"
                  >
                    {initials}
                  </button>

                  {dropdownOpen &&
                    menuPos &&
                    createPortal(
                      <div
                        ref={menuRef}
                        style={{
                          position: "absolute",
                          top: menuPos.top,
                          left: menuPos.left,
                          width: 192,
                          zIndex: 9999,
                        }}
                        className="bg-white rounded-lg shadow-lg py-2"
                      >
                        {isAdmin ? (
                          <>
                            <Link
                              to="/admin"
                              onClick={() => setDropdownOpen(false)}
                              className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                            >
                              Admin Dashboard
                            </Link>
                            <Link
                              to="/admin/listings"
                              onClick={() => setDropdownOpen(false)}
                              className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                            >
                              Listings
                            </Link>
                            <Link
                              to="/admin/transactions"
                              onClick={() => setDropdownOpen(false)}
                              className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                            >
                              Transactions
                            </Link>
                          </>
                        ) : (
                          <Link
                            to="/messages"
                            onClick={() => setDropdownOpen(false)}
                            className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                          >
                            Messages
                          </Link>
                        )}
                        <Link
                          to="/profile"
                          onClick={() => setDropdownOpen(false)}
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                          Profile
                        </Link>
                        <button
                          onClick={() => {
                            setDropdownOpen(false);
                            handleLogout();
                          }}
                          className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                          Logout
                        </button>
                      </div>,
                      document.body
                    )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="text-gray-600 hover:text-gray-900">
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="bg-[#dc143c] text-white px-4 py-2 rounded-lg hover:bg-red-700"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile: if logged in show avatar trigger, otherwise hamburger */}
          {user ? (
            <div className="md:hidden relative" ref={dropdownRef}>
              <button
                aria-haspopup="true"
                aria-expanded={dropdownOpen}
                onClick={() => setDropdownOpen((s) => !s)}
                className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-semibold text-gray-800"
              >
                {initials}
              </button>
              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-50">
                  <Link
                    to="/search"
                    onClick={() => setDropdownOpen(false)}
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Search
                  </Link>
                  <Link
                    to="/swaps"
                    onClick={() => setDropdownOpen(false)}
                    className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Swaps
                  </Link>
                  {user.role === "admin" ? (
                    <>
                      <Link
                        to="/admin"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Admin
                      </Link>

                      <Link
                        to="/admin/transactions"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Transactions
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/my-properties"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        My Properties
                      </Link>
                      <Link
                        to="/bookings"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Bookings
                      </Link>
                      <Link
                        to="/messages"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Messages
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Profile
                      </Link>
                    </>
                  )}
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button className="md:hidden" onClick={() => setIsOpen(!isOpen)}>
              <Menu size={24} />
            </button>
          )}
        </div>

        {isOpen && (
          <div className="md:hidden pb-4 flex flex-col gap-4">
            <Link to="/search" className="text-gray-600 hover:text-gray-900">
              Search
            </Link>
            {user ? (
              <>
                {isAdmin ? (
                  <>
                    <Link
                      to="/admin"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Admin
                    </Link>
                    <Link
                      to="/swaps"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Swaps
                    </Link>
                    <Link
                      to="/bookings"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Bookings
                    </Link>
                    <Link
                      to="/messages"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Messages
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/swaps"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Swaps
                    </Link>
                    <Link
                      to="/my-properties"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      My Properties
                    </Link>
                    <Link
                      to="/bookings"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Bookings
                    </Link>
                    <Link
                      to="/messages"
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Messages
                    </Link>
                  </>
                )}
                <Link
                  to="/profile"
                  className="text-gray-600 hover:text-gray-900"
                >
                  Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-left text-gray-600 hover:text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-gray-600 hover:text-gray-900">
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="bg-[#dc143c] text-white px-4 py-2 rounded-lg text-center"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
