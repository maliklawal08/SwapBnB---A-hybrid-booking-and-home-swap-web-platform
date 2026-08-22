"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import { api } from "../services/api"

interface User {
  id: number
  name: string
  email: string
  role?: string
  status?: string
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  signup: (firstName: string, lastName: string, email: string, password: string) => Promise<User>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export const AuthProvider: React.FC<React.PropsWithChildren<{}>> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await api.get("/auth/me")
        setUser(response.data)
      } catch {
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.post("/auth/login", { email, password })
    setUser(response.data)
    return response.data
  }, [])

  const signup = useCallback(async (firstName: string, lastName: string, email: string, password: string) => {
    const name = `${firstName} ${lastName}`.trim();
    const response = await api.post("/auth/signup", { name, email, password });
    setUser(response.data);
    return response.data
  }, [])

  const logout = useCallback(async () => {
    await api.post("/auth/logout", {})
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
