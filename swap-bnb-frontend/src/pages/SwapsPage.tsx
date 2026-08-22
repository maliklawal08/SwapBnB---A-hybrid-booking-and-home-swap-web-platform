"use client";

import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { MapPin, Calendar, Check, X } from "lucide-react";

interface SwapProposal {
  id: number;
  proposer_property_id: number;
  target_property_id: number;
  proposer_user_id: number;
  target_user_id: number;
  proposer_check_in: string;
  proposer_check_out: string;
  target_check_in: string;
  target_check_out: string;
  deposit: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  proposer_property_title: string;
  proposer_country?: string;
  proposer_state?: string;
  proposer_county?: string;
  target_property_title: string;
  target_country?: string;
  target_state?: string;
  target_county?: string;
  proposer_name: string;
  target_name: string;
}

export default function SwapsPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [proposals, setProposals] = useState<SwapProposal[]>([]);
  const [loadingProposals, setLoadingProposals] = useState(false);
  const [tab, setTab] = useState<"proposals" | "history">("proposals");

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (user) {
      loadProposals();
    }
  }, [user]);

  const loadProposals = async () => {
    setLoadingProposals(true);
    try {
      const response = await fetch("http://localhost:5000/api/swaps", {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to load proposals");
      const data = await response.json();
      // backend returns an array of proposals
      setProposals(data || []);
    } catch (error) {
      console.error("Failed to load proposals:", error);
    } finally {
      setLoadingProposals(false);
    }
  };

  const handleResponse = async (
    proposalId: number,
    status: "accepted" | "rejected"
  ) => {
    try {
      const response = await fetch(
        `http://localhost:5000/api/swaps/${proposalId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ status }),
        }
      );
      if (!response.ok) throw new Error("Failed to update proposal");
      loadProposals();
    } catch (error) {
      console.error("Failed to update proposal:", error);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      accepted: "bg-green-100 text-green-800",
      rejected: "bg-red-100 text-red-800",
      pending: "bg-yellow-100 text-yellow-800",
      cancelled: "bg-red-100 text-red-800",
    };
    return styles[status] || "bg-gray-100 text-gray-800";
  };

  const isRecipient = (proposal: SwapProposal) =>
    proposal.target_user_id === user?.id;

  if (loading || !user) {
    return null;
  }

  return (
    <div className="bg-gray-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl md:text-4xl font-bold">Home Swaps</h1>
          <Link
            to="/swaps/propose"
            className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700"
          >
            Propose a Swap
          </Link>
        </div>

        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setTab("proposals")}
              className={`px-4 py-2 rounded-lg ${
                tab === "proposals"
                  ? "bg-red-600 text-white"
                  : "bg-white text-gray-700 border"
              }`}
            >
              Proposals
            </button>
            <button
              onClick={() => setTab("history")}
              className={`px-4 py-2 rounded-lg ${
                tab === "history"
                  ? "bg-red-600 text-white"
                  : "bg-white text-gray-700 border"
              }`}
            >
              History
            </button>
          </div>
          {/* <Link to="/swaps/propose" className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700">
            Propose a Swap
          </Link> */}
        </div>

        {loadingProposals ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading proposals...</p>
          </div>
        ) : proposals.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <h2 className="text-2xl font-bold mb-4">No swap proposals yet</h2>
            <p className="text-gray-600 mb-8">
              Start by proposing a swap with another host
            </p>
            <Link
              to="/swaps/propose"
              className="inline-block bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700"
            >
              Propose First Swap
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {tab === "proposals" ? (
              <>
                <h2 className="text-xl font-semibold">Pending Proposals</h2>
                {proposals.filter((p) => p.status === "pending").length ===
                0 ? (
                  <div className="text-gray-600">No pending proposals.</div>
                ) : (
                  proposals
                    .filter((p) => p.status === "pending")
                    .map((proposal) => (
                      <div
                        key={proposal.id}
                        className="bg-white rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100"
                      >
                        <div className="grid md:grid-cols-[1fr_auto_1fr] gap-8 p-8">
                          {/* Left Property */}
                          <div className="relative">
                            <div className="absolute -top-8 -left-8 w-20 h-20 bg-gradient-to-br from-red-50 to-red-100 rounded-full opacity-50"></div>
                            <div className="relative">
                              <div className="inline-block px-3 py-1 bg-red-50 text-red-600 text-xs font-semibold rounded-full mb-3">
                                {isRecipient(proposal)
                                  ? "Your Property"
                                  : "Your Offer"}
                              </div>
                              <h3 className="text-xl font-bold mb-3 text-gray-900">
                                {proposal.proposer_property_title}
                              </h3>
                              <div className="flex items-start gap-2 text-sm text-gray-600 mb-3">
                                <MapPin
                                  size={16}
                                  className="mt-0.5 flex-shrink-0 text-red-500"
                                />
                                <span>
                                  {[
                                    proposal.proposer_county,
                                    proposal.proposer_state,
                                    proposal.proposer_country,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")}
                                </span>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                                <div className="flex items-center gap-2 text-sm">
                                  <Calendar
                                    size={14}
                                    className="text-gray-500"
                                  />
                                  <span className="text-gray-700 font-medium">
                                    {proposal.proposer_check_in}
                                  </span>
                                  <span className="text-gray-400">→</span>
                                  <span className="text-gray-700 font-medium">
                                    {proposal.proposer_check_out}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-500">
                                  Hosted by{" "}
                                  <span className="font-medium text-gray-700">
                                    {proposal.proposer_name}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Swap Icon */}
                          <div className="flex items-center justify-center">
                            <div className="bg-gradient-to-br from-red-500 to-pink-500 text-white w-12 h-12 rounded-full flex items-center justify-center shadow-lg">
                              <span className="text-2xl">⇄</span>
                            </div>
                          </div>

                          {/* Right Property */}
                          <div className="relative">
                            <div className="absolute -top-8 -right-8 w-20 h-20 bg-gradient-to-br from-blue-50 to-blue-100 rounded-full opacity-50"></div>
                            <div className="relative">
                              <div className="inline-block px-3 py-1 bg-blue-50 text-blue-600 text-xs font-semibold rounded-full mb-3">
                                {isRecipient(proposal)
                                  ? "Requesting"
                                  : "Target Property"}
                              </div>
                              <h3 className="text-xl font-bold mb-3 text-gray-900">
                                {proposal.target_property_title}
                              </h3>
                              <div className="flex items-start gap-2 text-sm text-gray-600 mb-3">
                                <MapPin
                                  size={16}
                                  className="mt-0.5 flex-shrink-0 text-blue-500"
                                />
                                <span>
                                  {[
                                    proposal.target_county,
                                    proposal.target_state,
                                    proposal.target_country,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")}
                                </span>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                                <div className="flex items-center gap-2 text-sm">
                                  <Calendar
                                    size={14}
                                    className="text-gray-500"
                                  />
                                  <span className="text-gray-700 font-medium">
                                    {proposal.target_check_in}
                                  </span>
                                  <span className="text-gray-400">→</span>
                                  <span className="text-gray-700 font-medium">
                                    {proposal.target_check_out}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-500">
                                  Hosted by{" "}
                                  <span className="font-medium text-gray-700">
                                    {proposal.target_name}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Actions Bar */}
                        <div className="bg-gray-50 px-8 py-4 border-t border-gray-100 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span
                              className={`px-4 py-1.5 rounded-full text-xs font-semibold ${getStatusBadge(
                                proposal.status
                              )}`}
                            >
                              {proposal.status.charAt(0).toUpperCase() +
                                proposal.status.slice(1)}
                            </span>
                            <span className="text-xs text-gray-500">
                              Deposit: ${proposal.deposit}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <Link
                              to={`/swaps/${proposal.id}`}
                              className="text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors"
                            >
                              View Details →
                            </Link>
                            {proposal.status === "pending" &&
                              isRecipient(proposal) && (
                                <div className="flex gap-2 ml-4 border-l border-gray-300 pl-4">
                                  <button
                                    onClick={() =>
                                      handleResponse(proposal.id, "accepted")
                                    }
                                    className="flex items-center gap-2 bg-green-600 text-white hover:bg-green-700 px-5 py-2 rounded-lg text-sm font-semibold transition-colors shadow-sm"
                                  >
                                    <Check size={16} />
                                    Accept Swap
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleResponse(proposal.id, "rejected")
                                    }
                                    className="flex items-center gap-2 bg-white text-gray-700 hover:bg-gray-100 px-5 py-2 rounded-lg text-sm font-semibold transition-colors border border-gray-300"
                                  >
                                    <X size={16} />
                                    Decline
                                  </button>
                                </div>
                              )}
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold">Swap History</h2>
                {proposals.filter((p) => p.status !== "pending").length ===
                0 ? (
                  <div className="text-gray-600">No historical swaps yet.</div>
                ) : (
                  proposals
                    .filter((p) => p.status !== "pending")
                    .map((proposal) => (
                      <div
                        key={proposal.id}
                        className="bg-white rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100"
                      >
                        <div className="grid md:grid-cols-[1fr_auto_1fr] gap-8 p-8">
                          {/* Left Property */}
                          <div className="relative">
                            <div className="absolute -top-8 -left-8 w-20 h-20 bg-gradient-to-br from-red-50 to-red-100 rounded-full opacity-50"></div>
                            <div className="relative">
                              <div className="inline-block px-3 py-1 bg-red-50 text-red-600 text-xs font-semibold rounded-full mb-3">
                                {isRecipient(proposal)
                                  ? "Your Property"
                                  : "Your Offer"}
                              </div>
                              <h3 className="text-xl font-bold mb-3 text-gray-900">
                                {proposal.proposer_property_title}
                              </h3>
                              <div className="flex items-start gap-2 text-sm text-gray-600 mb-3">
                                <MapPin
                                  size={16}
                                  className="mt-0.5 flex-shrink-0 text-red-500"
                                />
                                <span>
                                  {[
                                    proposal.proposer_county,
                                    proposal.proposer_state,
                                    proposal.proposer_country,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")}
                                </span>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                                <div className="flex items-center gap-2 text-sm">
                                  <Calendar
                                    size={14}
                                    className="text-gray-500"
                                  />
                                  <span className="text-gray-700 font-medium">
                                    {proposal.proposer_check_in}
                                  </span>
                                  <span className="text-gray-400">→</span>
                                  <span className="text-gray-700 font-medium">
                                    {proposal.proposer_check_out}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-500">
                                  Hosted by{" "}
                                  <span className="font-medium text-gray-700">
                                    {proposal.proposer_name}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Swap Icon */}
                          <div className="flex items-center justify-center">
                            <div className="bg-gradient-to-br from-red-500 to-pink-500 text-white w-12 h-12 rounded-full flex items-center justify-center shadow-lg">
                              <span className="text-2xl">⇄</span>
                            </div>
                          </div>

                          {/* Right Property */}
                          <div className="relative">
                            <div className="absolute -top-8 -right-8 w-20 h-20 bg-gradient-to-br from-blue-50 to-blue-100 rounded-full opacity-50"></div>
                            <div className="relative">
                              <div className="inline-block px-3 py-1 bg-blue-50 text-blue-600 text-xs font-semibold rounded-full mb-3">
                                {isRecipient(proposal)
                                  ? "Requesting"
                                  : "Target Property"}
                              </div>
                              <h3 className="text-xl font-bold mb-3 text-gray-900">
                                {proposal.target_property_title}
                              </h3>
                              <div className="flex items-start gap-2 text-sm text-gray-600 mb-3">
                                <MapPin
                                  size={16}
                                  className="mt-0.5 flex-shrink-0 text-blue-500"
                                />
                                <span>
                                  {[
                                    proposal.target_county,
                                    proposal.target_state,
                                    proposal.target_country,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")}
                                </span>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                                <div className="flex items-center gap-2 text-sm">
                                  <Calendar
                                    size={14}
                                    className="text-gray-500"
                                  />
                                  <span className="text-gray-700 font-medium">
                                    {proposal.target_check_in}
                                  </span>
                                  <span className="text-gray-400">→</span>
                                  <span className="text-gray-700 font-medium">
                                    {proposal.target_check_out}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-500">
                                  Hosted by{" "}
                                  <span className="font-medium text-gray-700">
                                    {proposal.target_name}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Actions Bar */}
                        <div className="bg-gray-50 px-8 py-4 border-t border-gray-100 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span
                              className={`px-4 py-1.5 rounded-full text-xs font-semibold ${getStatusBadge(
                                proposal.status
                              )}`}
                            >
                              {proposal.status.charAt(0).toUpperCase() +
                                proposal.status.slice(1)}
                            </span>
                            <span className="text-xs text-gray-500">
                              Deposit: ${proposal.deposit}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <Link
                              to={`/swaps/${proposal.id}`}
                              className="text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors"
                            >
                              View Details →
                            </Link>
                            {proposal.status === "pending" &&
                              isRecipient(proposal) && (
                                <div className="flex gap-2 ml-4 border-l border-gray-300 pl-4">
                                  <button
                                    onClick={() =>
                                      handleResponse(proposal.id, "accepted")
                                    }
                                    className="flex items-center gap-2 bg-green-600 text-white hover:bg-green-700 px-5 py-2 rounded-lg text-sm font-semibold transition-colors shadow-sm"
                                  >
                                    <Check size={16} />
                                    Accept Swap
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleResponse(proposal.id, "rejected")
                                    }
                                    className="flex items-center gap-2 bg-white text-gray-700 hover:bg-gray-100 px-5 py-2 rounded-lg text-sm font-semibold transition-colors border border-gray-300"
                                  >
                                    <X size={16} />
                                    Decline
                                  </button>
                                </div>
                              )}
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
