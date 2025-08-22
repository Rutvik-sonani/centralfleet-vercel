"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  company: string
  role: "customer" | "admin"
  avatar?: string
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  updateUser: (userData: Partial<User>) => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Mock user data
const mockUser: User = {
  id: "user-001",
  email: "john.smith@dealership.com",
  firstName: "John",
  lastName: "Smith",
  company: "Smith Auto Dealership",
  role: "customer",
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isClient, setIsClient] = useState(false)

  // Prevent hydration mismatch
  useEffect(() => {
    setIsClient(true)
  }, [])

  // Check for existing session on mount
  useEffect(() => {
    if (!isClient) return
    
    const checkAuth = async () => {
      try {
        // Check localStorage for existing session (client-side only)
        const storedUser = typeof window !== 'undefined' ? localStorage.getItem("central-fleet-user") : null
        const storedToken = typeof window !== 'undefined' ? localStorage.getItem("central-fleet-token") : null

        if (storedUser && storedToken) {
          // Validate token (in real app, this would be an API call)
          const userData = JSON.parse(storedUser)
          setUser(userData)
        }
      } catch (error) {
        console.error("Auth check failed:", error)
        // Clear invalid data (client-side only)
        if (typeof window !== 'undefined') {
          localStorage.removeItem("central-fleet-user")
          localStorage.removeItem("central-fleet-token")
        }
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [isClient])

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true)

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000))

      // Mock authentication logic
      if (email === "john.smith@dealership.com" && password === "password123") {
        const token = `mock-jwt-token-${Date.now()}`

        // Store user and token (client-side only)
        if (typeof window !== 'undefined') {
          localStorage.setItem("central-fleet-user", JSON.stringify(mockUser))
          localStorage.setItem("central-fleet-token", token)
        }

        setUser(mockUser)
        return { success: true }
      } else {
        return { success: false, error: "Invalid email or password" }
      }
    } catch (error) {
      return { success: false, error: "Login failed. Please try again." }
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem("central-fleet-user")
      localStorage.removeItem("central-fleet-token")
      window.location.href = "/login"
    }
    setUser(null)
  }

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData }
      setUser(updatedUser)
      if (typeof window !== 'undefined') {
        localStorage.setItem("central-fleet-user", JSON.stringify(updatedUser))
      }
    }
  }

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    updateUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
