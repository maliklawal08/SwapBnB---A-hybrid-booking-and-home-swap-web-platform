"use client";

import { useState, useEffect } from "react";
import { Country, State, City } from "country-state-city";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Sliders } from "lucide-react";
import PropertyCard from "../components/PropertyCard";
import DateRangePicker from "../components/DateRangePicker";
import { api } from "../services/api";

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [country, setCountry] = useState("");
  const [countries, setCountries] = useState<any[]>([]);
  const [stateValue, setStateValue] = useState("");
  const [states, setStates] = useState<any[]>([]);
  const [county, setCounty] = useState("");
  const [counties, setCounties] = useState<any[]>([]);
  const [maxPrice, setMaxPrice] = useState<number>(200000);
  const [dateRange, setDateRange] = useState<{ start?: string; end?: string }>(
    {}
  );
  const [guests, setGuests] = useState<string>("1");
  const [swapOnly, setSwapOnly] = useState<boolean>(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setCountries(Country.getAllCountries());
    const fetchProperties = async () => {
      try {
        setLoading(true);
        const qCountry = searchParams.get("country") || "";
        const qState = searchParams.get("state") || "";
        const qCounty = searchParams.get("county") || "";
        const params: any = {};
        if (qCountry) params.country = qCountry;
        if (qState) params.state = qState;
        if (qCounty) params.county = qCounty;
        const maxPriceParam = searchParams.get("maxPrice");
        if (maxPriceParam) params.maxPrice = Number(maxPriceParam);
        else params.maxPrice = maxPrice;
        const spCheckIn = searchParams.get("checkIn");
        const spCheckOut = searchParams.get("checkOut");
        if (spCheckIn && spCheckOut) {
          params.checkIn = spCheckIn;
          params.checkOut = spCheckOut;
        } else if (dateRange.start && dateRange.end) {
          params.checkIn = dateRange.start;
          params.checkOut = dateRange.end;
        }

        const swapOnlyParam = searchParams.get("swapOnly") === "1";
        if (swapOnlyParam) {
          params.swapOnly = "1";
        }
        const response = await api.get("/properties", { params });
        // Normalize backend shape: parse amenities JSON string, ensure consistent fields for UI
        const normalized = (response.data || []).map((p: any) => ({
          ...p,
          amenities:
            typeof p.amenities === "string"
              ? JSON.parse(p.amenities || "[]")
              : p.amenities || [],
        }));
        const guestsParam = Number(searchParams.get("guests") || 0);
        const filtered = normalized.filter((p: any) => {
          if (swapOnlyParam && !p.swapEnabled) return false;
          if (guestsParam && p.maxGuests && p.maxGuests < guestsParam)
            return false;
          return true;
        });
        setProperties(filtered);
      } catch (error) {
        console.error("Error fetching properties:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, [searchParams, maxPrice, dateRange]);

  // Sync local filter controls from URL params when the page loads or URL changes
  useEffect(() => {
    const qCountry = searchParams.get("country") || "";
    const qState = searchParams.get("state") || "";
    const qCounty = searchParams.get("county") || "";
    setCountry(qCountry);
    setStateValue(qState);
    setCounty(qCounty);
    setMaxPrice(Number(searchParams.get("maxPrice") || 2000000));
    setDateRange({
      start: searchParams.get("checkIn") || undefined,
      end: searchParams.get("checkOut") || undefined,
    });
    setGuests(searchParams.get("guests") || "1");
    setSwapOnly(searchParams.get("swapOnly") === "1");
  }, [searchParams]);

  // load countries and load states/counties when selections change
  useEffect(() => {
    setCountries(Country.getAllCountries());
  }, []);

  useEffect(() => {
    if (!country) return setStates([]);
    const cc = countries.find(
      (c) => c.name === country || c.isoCode === country
    );
    if (!cc) return setStates([]);
    setStates(State.getStatesOfCountry(cc.isoCode));
  }, [country, countries]);

  useEffect(() => {
    if (!country || !stateValue) return setCounties([]);
    const cc = countries.find(
      (c) => c.name === country || c.isoCode === country
    );
    const st = states.find(
      (s) => s.name === stateValue || s.isoCode === stateValue
    );
    if (!cc || !st) return setCounties([]);
    setCounties(City.getCitiesOfState(cc.isoCode, st.isoCode));
  }, [country, stateValue, countries, states]);

  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (country) params.set("country", country);
    if (stateValue) params.set("state", stateValue);
    if (county) params.set("county", county);
    if (dateRange.start) params.set("checkIn", dateRange.start);
    if (dateRange.end) params.set("checkOut", dateRange.end);
    if (maxPrice) params.set("maxPrice", String(maxPrice));
    if (guests) params.set("guests", guests);
    if (swapOnly) params.set("swapOnly", "1");
    navigate(`/search?${params.toString()}`);
    setShowMobileFilters(false);
  };

  const clearFilters = () => {
    setCountry("");
    setStateValue("");
    setCounty("");
    setDateRange({});
    setMaxPrice(2000000);
    setGuests("1");
    setSwapOnly(false);
    navigate(`/search`);
    setShowMobileFilters(false);
  };

  const FilterPanel = (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
        <Sliders size={20} />
        Filters
      </h3>

      <div className="space-y-6">
        <div>
          <label className="block font-semibold mb-2">Country</label>
          <select
            value={country}
            onChange={(e) => {
              const val = e.target.value;
              setCountry(val);
              setStateValue("");
              setCounty("");
            }}
            className="w-full"
          >
            <option value="">Any country</option>
            {countries.map((c) => (
              <option key={c.isoCode} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-2">State / Region</label>
          <select
            value={stateValue}
            onChange={(e) => {
              const val = e.target.value;
              setStateValue(val);
              setCounty("");
            }}
            className="w-full"
          >
            <option value="">Any state</option>
            {states.map((s) => (
              <option key={s.isoCode} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-2">County / City</label>
          <select
            value={county}
            onChange={(e) => setCounty(e.target.value)}
            className="w-full"
          >
            <option value="">Any county/city</option>
            {counties.map((c) => (
              <option
                key={c.id || `${c.latitude}-${c.longitude}`}
                value={c.name}
              >
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-2">Dates</label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-left hover:border-gray-400 transition-colors"
            >
              {dateRange.start && dateRange.end
                ? `${new Date(dateRange.start).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })} - ${new Date(dateRange.end).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}`
                : "Add dates"}
            </button>
            {showDatePicker && (
              <div className="absolute top-full mt-2 left-0 z-50 bg-white rounded-xl shadow-2xl border border-gray-200 p-4">
                <DateRangePicker
                  value={dateRange}
                  onChange={(range) => {
                    setDateRange(range);
                    if (range.start && range.end) {
                      setShowDatePicker(false);
                    }
                  }}
                  showMonths={1}
                  minDate={new Date().toISOString().split("T")[0]}
                />
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block font-semibold mb-2">Guests</label>
          <select
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            className="w-full"
          >
            {[1, 2, 3, 4, 5, 6, 8].map((num) => (
              <option key={num} value={String(num)}>
                {num} {num === 1 ? "Guest" : "Guests"}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-2">Max Price</label>
          <input
            type="range"
            min={0}
            max={2000000}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-full"
          />
          <div className="text-sm text-gray-600 mt-2">Up to £{maxPrice}</div>
        </div>

        <div className="flex items-center gap-2">
          <input
            id="swapOnly"
            type="checkbox"
            checked={swapOnly}
            onChange={(e) => setSwapOnly(e.target.checked)}
            className="w-4 h-4"
          />
          <label htmlFor="swapOnly" className="text-sm text-gray-600">
            Show swap-only properties
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <button
            onClick={applyFilters}
            className="flex-1 bg-[#dc143c] text-white px-4 py-2 rounded-lg hover:bg-red-700"
          >
            Apply Filters
          </button>
          <button
            onClick={clearFilters}
            className="flex-1 bg-gray-100 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-200"
          >
            Clear Filters
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <aside className="md:col-span-1 hidden md:block">{FilterPanel}</aside>

        {/* Mobile filter button */}
        <div className="md:hidden flex items-center justify-between gap-4 transform z-50">
          <h2 className="font-medium text-xl">Search Results</h2>
          <button
            onClick={() => setShowMobileFilters(true)}
            className="inline-flex items-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-full shadow-lg hover:bg-gray-800 transition-colors"
          >
            <Sliders size={18} />
            Filters
          </button>
        </div>

        {/* Mobile full-screen modal */}
        {showMobileFilters && (
          <div className="fixed inset-0 z-[100] bg-white md:hidden overflow-y-auto">
            <div className="p-4">
              <div className="flex items-center justify-between mb-6">
                <button
                  onClick={() => setShowMobileFilters(false)}
                  className="text-2xl font-light"
                >
                  ×
                </button>
                <h2 className="text-lg font-semibold">Filters</h2>
                <div className="w-8" />
              </div>

              <div className="space-y-6">{FilterPanel}</div>
            </div>
          </div>
        )}

        <div className="md:col-span-3">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Loading properties...</p>
            </div>
          ) : properties.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">
                No properties found. Try adjusting your filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {properties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
