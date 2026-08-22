"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { Country } from "country-state-city";
import { Search, Minus, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import DateRangePicker from "./DateRangePicker";

interface Option {
  name: string;
  isoCode?: string;
  id?: string | number;
}

type GuestCounts = {
  adults: number;
  children: number;
  infants: number;
  pets: number;
};

export default function SearchForm() {
  const navigate = useNavigate();
  const [countries, setCountries] = useState<Option[]>([]);

  const [country, setCountry] = useState("");
  const [dateRange, setDateRange] = useState<{ start?: string; end?: string }>(
    {}
  );
  const [guestCounts, setGuestCounts] = useState<GuestCounts>({
    adults: 0,
    children: 0,
    infants: 0,
    pets: 0,
  });

  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCountries(Country.getAllCountries());
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        searchBarRef.current &&
        !searchBarRef.current.contains(e.target as Node)
      ) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const countryOptions = useMemo(
    () => countries.map((c) => ({ label: c.name, value: c.isoCode || c.name })),
    [countries]
  );

  const totalGuests = guestCounts.adults + guestCounts.children;

  const updateGuestCount = (type: keyof GuestCounts, delta: number) => {
    setGuestCounts((prev) => ({
      ...prev,
      [type]: Math.max(0, prev[type] + delta),
    }));
  };

  const formatDateRange = () => {
    if (!dateRange.start && !dateRange.end) return "Add dates";
    if (dateRange.start && !dateRange.end) {
      return new Date(dateRange.start).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }
    if (dateRange.start && dateRange.end) {
      const start = new Date(dateRange.start).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      const end = new Date(dateRange.end).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      return `${start} - ${end}`;
    }
    return "Add dates";
  };

  const formatGuests = () => {
    if (totalGuests === 0) return "Add guests";
    return `${totalGuests} guest${totalGuests !== 1 ? "s" : ""}`;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (dateRange.start && dateRange.end && dateRange.end < dateRange.start) {
      alert("Check-out date cannot be before check-in date");
      return;
    }

    const params = new URLSearchParams();
    if (country) params.set("country", country);
    if (dateRange.start) params.set("checkIn", dateRange.start);
    if (dateRange.end) params.set("checkOut", dateRange.end);
    if (totalGuests > 0) params.set("guests", String(totalGuests));
    navigate(`/search?${params.toString()}`);
    setActiveDropdown(null);
  };

  const renderGuestPicker = () => {
    return (
      <div className="p-6 w-96">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">Adults</div>
              <div className="text-sm text-gray-600">Ages 13 or above</div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => updateGuestCount("adults", -1)}
                disabled={guestCounts.adults === 0}
                className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-900 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-gray-300"
              >
                <Minus size={16} />
              </button>
              <span className="w-8 text-center">{guestCounts.adults}</span>
              <button
                type="button"
                onClick={() => updateGuestCount("adults", 1)}
                className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-900"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">Children</div>
              <div className="text-sm text-gray-600">Ages 2-12</div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => updateGuestCount("children", -1)}
                disabled={guestCounts.children === 0}
                className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-900 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-gray-300"
              >
                <Minus size={16} />
              </button>
              <span className="w-8 text-center">{guestCounts.children}</span>
              <button
                type="button"
                onClick={() => updateGuestCount("children", 1)}
                className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-900"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">Infants</div>
              <div className="text-sm text-gray-600">Under 2</div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => updateGuestCount("infants", -1)}
                disabled={guestCounts.infants === 0}
                className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-900 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-gray-300"
              >
                <Minus size={16} />
              </button>
              <span className="w-8 text-center">{guestCounts.infants}</span>
              <button
                type="button"
                onClick={() => updateGuestCount("infants", 1)}
                className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-900"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">Pets</div>
              <div className="text-sm text-gray-600 underline cursor-pointer">
                Bringing a service animal?
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => updateGuestCount("pets", -1)}
                disabled={guestCounts.pets === 0}
                className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-900 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-gray-300"
              >
                <Minus size={16} />
              </button>
              <span className="w-8 text-center">{guestCounts.pets}</span>
              <button
                type="button"
                onClick={() => updateGuestCount("pets", 1)}
                className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-900"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="relative">
      {/* Mobile Search Button */}
      <button
        type="button"
        onClick={() => setShowMobileSearch(true)}
        className="md:hidden w-full bg-white rounded-full shadow-lg border border-gray-300 px-4 py-3 flex items-center gap-3"
      >
        <Search size={20} className="text-gray-600" />
        <div className="flex-1 text-left">
          <div className="text-sm font-semibold">Where to?</div>
          <div className="text-xs text-gray-500">
            Anywhere • Any week • Add guests
          </div>
        </div>
      </button>

      {/* Mobile Search Modal */}
      {showMobileSearch && (
        <div className="fixed inset-0 z-[100] bg-white md:hidden overflow-y-auto">
          <div className="p-4">
            <div className="flex items-center justify-between mb-6">
              <button
                type="button"
                onClick={() => setShowMobileSearch(false)}
                className="text-2xl"
              >
                ×
              </button>
              <h2 className="text-lg font-semibold">Filters</h2>
              <div className="w-8" />
            </div>

            <form
              onSubmit={(e) => {
                handleSubmit(e);
                setShowMobileSearch(false);
              }}
              className="space-y-6"
            >
              {/* Where */}
              <div>
                <label className="block text-xs font-semibold mb-2">
                  Where
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full"
                >
                  <option value="">Search destinations</option>
                  {countryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* When */}
              <div>
                <label className="block text-xs font-semibold mb-2">When</label>
                <div className="border border-gray-300 rounded-lg p-4">
                  <DateRangePicker
                    value={dateRange}
                    onChange={(range) => setDateRange(range)}
                    showMonths={1}
                    minDate={new Date().toISOString().split("T")[0]}
                  />
                </div>
              </div>

              {/* Who */}
              <div>
                <label className="block text-xs font-semibold mb-2">Who</label>
                <div className="border border-gray-300 rounded-lg p-4">
                  {renderGuestPicker()}
                </div>
              </div>

              {/* Actions */}
              <div className="sticky bottom-0 bg-white border-t border-gray-200 pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCountry("");
                    setDateRange({});
                    setGuestCounts({
                      adults: 0,
                      children: 0,
                      infants: 0,
                      pets: 0,
                    });
                  }}
                  className="flex-1 px-6 py-3 border border-gray-300 rounded-lg font-semibold hover:bg-gray-50"
                >
                  Clear all
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#dc143c] text-white rounded-lg px-6 py-3 font-semibold hover:bg-[#b50f30] flex items-center justify-center gap-2"
                >
                  <Search size={18} />
                  Search
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Desktop Search Form */}
      <form onSubmit={handleSubmit} className="hidden md:block">
        <div
          ref={searchBarRef}
          className="bg-white rounded-full shadow-lg border border-gray-300 hover:shadow-xl transition-shadow flex items-center divide-x divide-gray-300 max-w-[850px] mx-auto"
        >
          {/* Where */}
          <button
            type="button"
            onClick={() =>
              setActiveDropdown(activeDropdown === "where" ? null : "where")
            }
            className={`flex-1 px-6 py-4 text-left rounded-l-full hover:bg-gray-100 transition-colors ${
              activeDropdown === "where" ? "bg-gray-100 shadow-lg" : ""
            }`}
          >
            <div className="text-xs font-semibold mb-1">Where</div>
            <div className="text-sm text-gray-600">
              {country
                ? countryOptions.find((c) => c.value === country)?.label
                : "Search destinations"}
            </div>
          </button>

          {/* When */}
          <button
            type="button"
            onClick={() =>
              setActiveDropdown(activeDropdown === "when" ? null : "when")
            }
            className={`flex-1 px-6 py-4 text-left hover:bg-gray-100 transition-colors ${
              activeDropdown === "when" ? "bg-gray-100 shadow-lg" : ""
            }`}
          >
            <div className="text-xs font-semibold mb-1">When</div>
            <div className="text-sm text-gray-600">{formatDateRange()}</div>
          </button>

          {/* Who */}
          <div className="flex items-center flex-1">
            <button
              type="button"
              onClick={() =>
                setActiveDropdown(activeDropdown === "who" ? null : "who")
              }
              className={`flex-1 px-6 py-4 text-left hover:bg-gray-100 transition-colors ${
                activeDropdown === "who" ? "bg-gray-100" : ""
              }`}
            >
              <div className="text-xs font-semibold mb-1">Who</div>
              <div className="text-sm text-gray-600">{formatGuests()}</div>
            </button>

            <button
              type="submit"
              className="bg-[#dc143c] hover:bg-[#b50f30] text-white rounded-full p-4 m-2 transition-colors"
            >
              <Search size={20} />
            </button>
          </div>
        </div>

        {/* Dropdowns */}
        {activeDropdown && (
          <div
            ref={dropdownRef}
            className="absolute top-full mt-4 left-1/2 -translate-x-1/2 bg-white rounded-3xl shadow-2xl border border-gray-200 z-50 !transition-all"
          >
            {activeDropdown === "where" && (
              <div className="p-6 w-96">
                <label className="block text-sm font-semibold mb-3">
                  Search by region
                </label>
                <select
                  value={country}
                  onChange={(e) => {
                    setCountry(e.target.value);
                    setActiveDropdown(null);
                  }}
                  className="w-full"
                >
                  <option value="">Select country</option>
                  {countryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {activeDropdown === "when" && (
              <div className="p-6">
                <DateRangePicker
                  value={dateRange}
                  onChange={(range) => setDateRange(range)}
                  showMonths={2}
                  minDate={new Date().toISOString().split("T")[0]}
                />
              </div>
            )}

            {activeDropdown === "who" && renderGuestPicker()}
          </div>
        )}
      </form>
    </div>
  );
}
