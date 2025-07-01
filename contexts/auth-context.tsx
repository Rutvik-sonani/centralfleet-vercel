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
  refreshUser: () => Promise<void>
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

  // Check for existing session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Check localStorage for existing session
        const storedUser = localStorage.getItem("central-fleet-user")
        const storedToken = localStorage.getItem("central-fleet-token")

        if (storedUser && storedToken) {
          // Try to refresh user data from database to get latest info
          try {
            const response = await fetch('/api/profile/me', {
              method: 'GET',
              credentials: 'include',
            })

            if (response.ok) {
              const data = await response.json()
              if (data.success && data.user) {
                setUser(data.user)
                localStorage.setItem("central-fleet-user", JSON.stringify(data.user))
                return
              }
            }
          } catch (refreshError) {
            console.log("Could not refresh user data, using stored data")
          }

          // Fallback to stored user data if refresh fails
          const userData = JSON.parse(storedUser)
          setUser(userData)
        }
      } catch (error) {
        console.error("Auth check failed:", error)
        // Clear invalid data
        localStorage.removeItem("central-fleet-user")
        localStorage.removeItem("central-fleet-token")
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [])

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true)

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        // Store user and token
        localStorage.setItem("central-fleet-user", JSON.stringify(data.user))
        localStorage.setItem("central-fleet-token", data.token)

        setUser(data.user)
        return { success: true }
      } else {
        return { success: false, error: data.error || "Login failed" }
      }
    } catch (error) {
      return { success: false, error: "Login failed. Please try again." }
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem("central-fleet-user")
    localStorage.removeItem("central-fleet-token")
    setUser(null)
    window.location.href = "/login"
  }

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData }
      setUser(updatedUser)
      localStorage.setItem("central-fleet-user", JSON.stringify(updatedUser))
    }
  }

  const refreshUser = async () => {
    try {
      setIsLoading(true)
      
      const response = await fetch('/api/profile/me', {
        method: 'GET',
        credentials: 'include', // Include cookies
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success && data.user) {
          setUser(data.user)
          localStorage.setItem("central-fleet-user", JSON.stringify(data.user))
        }
      }
    } catch (error) {
      console.error('Failed to refresh user:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
    updateUser,
    refreshUser,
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
