"use client";

import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
// NComboBox removed: using fullscreen search modal instead
import FullScreenModal from "../components/FullScreenModal";
import PropertySearchModal from "../components/PropertySearchModal";
import DateRangePicker from "../components/DateRangePicker";

type AvRange = { start: string; end: string; type?: string }
import { Property } from "./MyPropertiesPage";


export default function ProposeSwapPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [myProperties, setMyProperties] = useState<Property[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    myPropertyId: "",
    targetPropertyId: "",
    checkIn1: "",
    checkOut1: "",
    checkIn2: "",
    checkOut2: "",
  });
  const [selectedTarget, setSelectedTarget] = useState<any | null>(null);
  const [openSearch, setOpenSearch] = useState(false);
  const [myAvailability, setMyAvailability] = useState<AvRange[]>([])
  const [targetAvailability, setTargetAvailability] = useState<AvRange[]>([])
  const [loadingMyAvailability, setLoadingMyAvailability] = useState(false)
  const [loadingTargetAvailability, setLoadingTargetAvailability] = useState(false)
  const [showMyDatePicker, setShowMyDatePicker] = useState(false)
  const [showTargetDatePicker, setShowTargetDatePicker] = useState(false)

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) loadMyProperties();
  }, [user]);

  // Fetch availability for my property when selected
  useEffect(() => {
    const id = form.myPropertyId
    if (!id) {
      setMyAvailability([])
      return
    }
    let mounted = true
    ;(async () => {
      try {
        setLoadingMyAvailability(true)
        const res = await fetch(`http://localhost:5000/api/properties/${id}/availability`)
        if (!res.ok) {
          setMyAvailability([])
          return
        }
        const data = await res.json()
        if (!mounted) return
        setMyAvailability(data || [])
      } catch (err) {
        console.error(err)
        if (mounted) setMyAvailability([])
      } finally {
        if (mounted) setLoadingMyAvailability(false)
      }
    })()
    return () => { mounted = false }
  }, [form.myPropertyId])

  // Fetch availability for target property when selected
  useEffect(() => {
    const id = form.targetPropertyId
    if (!id) {
      setTargetAvailability([])
      return
    }
    let mounted = true
    ;(async () => {
      try {
        setLoadingTargetAvailability(true)
        const res = await fetch(`http://localhost:5000/api/properties/${id}/availability`)
        if (!res.ok) {
          setTargetAvailability([])
          return
        }
        const data = await res.json()
        if (!mounted) return
        setTargetAvailability(data || [])
      } catch (err) {
        console.error(err)
        if (mounted) setTargetAvailability([])
      } finally {
        if (mounted) setLoadingTargetAvailability(false)
      }
    })()
    return () => { mounted = false }
  }, [form.targetPropertyId])

  // Read optional query params to prefill properties
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const p1 = params.get("proposerPropertyId");
    const p2 = params.get("targetPropertyId");
    setForm((f) => ({
      ...f,
      myPropertyId: p1 || f.myPropertyId,
      targetPropertyId: p2 || f.targetPropertyId,
    }));
    if (p2) {
      // if a targetPropertyId was provided, fetch its details to show as selected
      (async () => {
        try {
          const res = await fetch(`http://localhost:5000/api/properties/${p2}`);
          if (res.ok) {
            const d = await res.json();
            setSelectedTarget(d);
          }
        } catch (err) {
          console.error(err);
        }
      })();
    }
  }, []);

  const loadMyProperties = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/properties/mine",
        { credentials: "include" }
      );
      if (!response.ok) throw new Error("Failed to load your properties");
      const data = await response.json();
      const arr = data || [];
      setMyProperties(arr);
      // if user has exactly one property, auto-select it
      if (arr.length === 1) {
        setForm((f) => ({ ...f, myPropertyId: String(arr[0].id) }));
      }
    } catch (err) {
      console.error(err);
    } finally {
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target as any;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // basic validation
    if (!form.myPropertyId || !form.targetPropertyId) {
      setError("Select your property and enter the target property ID");
      return;
    }
    if (!form.checkIn1 || !form.checkOut1 || !form.checkIn2 || !form.checkOut2) {
      setError("Please provide both date ranges");
      return;
    }

    // Validate date ordering: each check-in must be before its check-out
    const in1 = new Date(form.checkIn1)
    const out1 = new Date(form.checkOut1)
    const in2 = new Date(form.checkIn2)
    const out2 = new Date(form.checkOut2)

    if (isNaN(in1.getTime()) || isNaN(out1.getTime()) || isNaN(in2.getTime()) || isNaN(out2.getTime())) {
      setError("One or more dates are invalid")
      return
    }

    if (in1 >= out1) {
      setError("Your (swapper) check-in must be before your check-out")
      return
    }

    if (in2 >= out2) {
      setError("Target property's check-in must be before its check-out")
      return
    }

    // Ensure selected ranges do not overlap blocked/occupied ranges
    const overlaps = (s: string, e: string, b: AvRange) => {
      return s < b.end && e > b.start
    }

    if (form.myPropertyId) {
      const conflict = myAvailability.some((b) => overlaps(form.checkIn1, form.checkOut1, b))
      if (conflict) {
        setError("Your selected dates overlap existing bookings/swaps/blocks for your property")
        return
      }
    }

    if (form.targetPropertyId) {
      const conflict = targetAvailability.some((b) => overlaps(form.checkIn2, form.checkOut2, b))
      if (conflict) {
        setError("Target property's selected dates overlap existing bookings/swaps/blocks")
        return
      }
    }

    try {
      const response = await fetch("http://localhost:5000/api/swaps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          proposerPropertyId: Number(form.myPropertyId),
          targetPropertyId: Number(form.targetPropertyId),
          proposerCheckIn: form.checkIn1,
          proposerCheckOut: form.checkOut1,
          targetCheckIn: form.checkIn2,
          targetCheckOut: form.checkOut2,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Failed to propose swap");
      }

      const data = await response.json();
      // data contains { swap }
      const created = data?.swap ?? data;
      if (created && created.id) {
        navigate(`/swaps/confirmation?swapId=${created.id}`);
      } else {
        navigate("/swaps");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    }
  };

  // fetchProps removed: unused after replacing NComboBox with modal

  if (loading || !user) return null;

  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold mb-6">Propose a Home Swap</h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl shadow-lg p-6 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium mb-2">
              Your property
            </label>
            <select
              name="myPropertyId"
              value={form.myPropertyId}
              onChange={handleChange}
              className="w-full"
            >
              <option value="">-- Select your property --</option>
              {myProperties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} (
                  {[p.county, p.state, p.country].filter(Boolean).join(", ")})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Find target property
            </label>
            <div className="mb-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOpenSearch(true)}
                  className="bg-gray-100 px-4 py-2 rounded w-full text-left"
                >
                  Find target property
                </button>
              </div>
            </div>

            {selectedTarget && (
              <div className="mt-4 bg-white border rounded p-3">
                <div className="font-semibold">Selected target</div>
                <div className="text-sm text-gray-600">
                  {selectedTarget.title} —{" "}
                  {[
                    selectedTarget.county,
                    selectedTarget.state,
                    selectedTarget.country,
                  ]
                    .filter(Boolean)
                    .join(", ")}{" "}
                  (ID: {selectedTarget.id})
                </div>
              </div>
            )}

            <FullScreenModal
              open={openSearch}
              onClose={() => setOpenSearch(false)}
            >
              <div className="max-w-6xl mx-auto">
                <h2 className="text-2xl font-bold mb-4">Search properties</h2>
                <PropertySearchModal
                  onSelect={(p) => {
                    setSelectedTarget(p);
                    setForm((f) => ({ ...f, targetPropertyId: String(p.id) }));
                    setOpenSearch(false);
                  }}
                />
              </div>
            </FullScreenModal>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Swapper's dates (your check-in / check-out)
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowMyDatePicker(!showMyDatePicker)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-left hover:border-gray-400 transition-colors"
                >
                  {form.checkIn1 && form.checkOut1
                    ? `${new Date(form.checkIn1).toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${new Date(form.checkOut1).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                    : "Select dates"}
                </button>
                {showMyDatePicker && (
                  <div className="absolute top-full mt-2 left-0 z-50 bg-white rounded-xl shadow-2xl border border-gray-200 p-4">
                    <DateRangePicker
                      value={{ start: form.checkIn1 || undefined, end: form.checkOut1 || undefined }}
                      onChange={(v) => {
                        setForm((f) => ({ ...f, checkIn1: v.start || "", checkOut1: v.end || "" }));
                        if (v.start && v.end) {
                          setShowMyDatePicker(false);
                        }
                      }}
                      availabilityRanges={myAvailability}
                      showMonths={1}
                      minDate={new Date().toISOString().slice(0,10)}
                    />
                  </div>
                )}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Swapee's dates (target check-in / check-out)
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowTargetDatePicker(!showTargetDatePicker)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-left hover:border-gray-400 transition-colors"
                >
                  {form.checkIn2 && form.checkOut2
                    ? `${new Date(form.checkIn2).toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${new Date(form.checkOut2).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                    : "Select dates"}
                </button>
                {showTargetDatePicker && (
                  <div className="absolute top-full mt-2 left-0 z-50 bg-white rounded-xl shadow-2xl border border-gray-200 p-4">
                    <DateRangePicker
                      value={{ start: form.checkIn2 || undefined, end: form.checkOut2 || undefined }}
                      onChange={(v) => {
                        setForm((f) => ({ ...f, checkIn2: v.start || "", checkOut2: v.end || "" }));
                        if (v.start && v.end) {
                          setShowTargetDatePicker(false);
                        }
                      }}
                      availabilityRanges={targetAvailability}
                      showMonths={1}
                      minDate={new Date().toISOString().slice(0,10)}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-2 flex gap-4 text-sm text-gray-600">
            <div>
              <span className="inline-block w-3 h-3 bg-red-600 mr-2 align-middle" /> Booked/Swap ranges
              {loadingMyAvailability || loadingTargetAvailability ? <span className="ml-2 text-xs text-gray-500">(loading availability...)</span> : null}
            </div>
            <div>
              <span className="inline-block w-3 h-3 bg-gray-400 mr-2 align-middle" /> Manual blocks
            </div>
          </div>

          {/* Direct swap - no deposit required */}

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-red-600 text-white px-6 py-2 rounded-lg"
            >
              Propose Swap
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
