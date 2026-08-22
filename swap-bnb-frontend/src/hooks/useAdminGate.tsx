import { useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "./useAuth"

export function useAdminGate() {
  const navigate = useNavigate()
  const auth = useAuth()
  const { user, loading } = auth

  useEffect(() => {
    if (!loading && user?.role !== "admin") {
      navigate("/", { replace: true })
    }
  }, [loading, user, navigate])

  const ready = !loading && user?.role === "admin"
  return { ...auth, ready }
}
