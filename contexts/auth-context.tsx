"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  company: string
  role: "CUSTOMER" | "ADMIN"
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
  role: "CUSTOMER",
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Check for existing session on mount
  useEffect(() => {
    const checkAuth = async () => {
      console.log('AuthContext: Starting auth check...')
      try {
        // First, try to validate session with server (this checks HTTP-only cookies)
        try {
          console.log('AuthContext: Checking server session...')
          const response = await fetch('/api/profile/me', {
            method: 'GET',
            credentials: 'include',
          })

          if (response.ok) {
            const data = await response.json()
            if (data.success && data.user) {
              // Server session is valid, use fresh data
              console.log('AuthContext: Server session valid, user authenticated:', data.user.email)
              setUser(data.user)
              localStorage.setItem("central-fleet-user", JSON.stringify(data.user))
              setIsLoading(false)
              return
            }
          } else {
            console.log('AuthContext: Server session check failed with status:', response.status)
          }
        } catch (serverError) {
          console.log("AuthContext: Server session check failed:", serverError)
        }

        // If server session failed, check localStorage for fallback
        const storedUser = localStorage.getItem("central-fleet-user")
        const storedToken = localStorage.getItem("central-fleet-token")

        if (storedUser && storedToken) {
          console.log("AuthContext: Using stored user data as fallback")
          const userData = JSON.parse(storedUser)
          setUser(userData)
        } else {
          console.log("AuthContext: No valid session found, user not authenticated")
          setUser(null)
        }
      } catch (error) {
        console.error("AuthContext: Auth check failed:", error)
        // Clear invalid data
        localStorage.removeItem("central-fleet-user")
        localStorage.removeItem("central-fleet-token")
        setUser(null)
      } finally {
        console.log('AuthContext: Auth check complete, setting loading to false')
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [])

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      console.log('AuthContext: Starting login for:', email)
      setIsLoading(true)

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Important for cookies
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        console.log('AuthContext: Login successful for user:', data.user.email)
        // Store user and token
        localStorage.setItem("central-fleet-user", JSON.stringify(data.user))
        localStorage.setItem("central-fleet-token", data.token)

        setUser(data.user)
        return { success: true }
      } else {
        console.log('AuthContext: Login failed:', data.error)
        return { success: false, error: data.error || "Login failed" }
      }
    } catch (error) {
      console.error('AuthContext: Login error:', error)
      return { success: false, error: "Login failed. Please try again." }
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    console.log('AuthContext: Logging out user')
    localStorage.removeItem("central-fleet-user")
    localStorage.removeItem("central-fleet-token")
    setUser(null)
    // Don't redirect here - let the component handle it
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
