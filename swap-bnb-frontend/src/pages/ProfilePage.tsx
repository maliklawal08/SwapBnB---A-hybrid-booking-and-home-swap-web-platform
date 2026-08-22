import React, { useEffect, useState } from "react"
import { useAuth } from "../hooks/useAuth"

export default function ProfilePage() {
  const { user, loading } = useAuth()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [oldPassword, setOldPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [newPassword2, setNewPassword2] = useState("")
  const [pwMessage, setPwMessage] = useState<string | null>(null)
  const [pwError, setPwError] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      setName(user.name || "")
      setEmail(user.email || "")
    }
  }, [user])

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)
    setError(null)
    try {
      const res = await fetch("/api/auth/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, email })
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d.message || "Failed to update profile")
      }
      setMessage("Profile updated")
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwMessage(null)
    setPwError(null)
    if (!oldPassword || !newPassword || !newPassword2) {
      setPwError("Please fill all fields")
      return
    }
    if (newPassword !== newPassword2) {
      setPwError("New passwords do not match")
      return
    }
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ oldPassword, newPassword })
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d.message || "Failed to change password")
      }
      setPwMessage("Password changed successfully")
      setOldPassword("")
      setNewPassword("")
      setNewPassword2("")
    } catch (err) {
      setPwError(err instanceof Error ? err.message : String(err))
    }
  }

  if (loading) return null

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <h1 className="text-2xl font-bold mb-6">Your Profile</h1>

      <form onSubmit={saveProfile} className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="font-semibold mb-4">Profile</h2>
        {message && <div className="mb-3 text-sm text-green-700">{message}</div>}
        {error && <div className="mb-3 text-sm text-red-700">{error}</div>}
        <div className="mb-3">
          <label className="block text-sm mb-1">Name</label>
          <input className="w-full px-3 py-2 border rounded" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="mb-3">
          <label className="block text-sm mb-1">Email</label>
          <input className="w-full px-3 py-2 border rounded" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="flex justify-end">
          <button className="bg-red-600 text-white px-4 py-2 rounded">Save</button>
        </div>
      </form>

      <form onSubmit={changePassword} className="bg-white p-6 rounded-lg shadow">
        <h2 className="font-semibold mb-4">Change Password</h2>
        {pwMessage && <div className="mb-3 text-sm text-green-700">{pwMessage}</div>}
        {pwError && <div className="mb-3 text-sm text-red-700">{pwError}</div>}
        <div className="mb-3">
          <label className="block text-sm mb-1">Old password</label>
          <input type="password" className="w-full px-3 py-2 border rounded" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
        </div>
        <div className="mb-3">
          <label className="block text-sm mb-1">New password</label>
          <input type="password" className="w-full px-3 py-2 border rounded" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        </div>
        <div className="mb-3">
          <label className="block text-sm mb-1">Confirm new password</label>
          <input type="password" className="w-full px-3 py-2 border rounded" value={newPassword2} onChange={(e) => setNewPassword2(e.target.value)} />
        </div>
        <div className="flex justify-end">
          <button className="bg-red-600 text-white px-4 py-2 rounded">Change password</button>
        </div>
      </form>
    </div>
  )
}
