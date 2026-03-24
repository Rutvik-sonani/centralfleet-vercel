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
  organizationRole: "OWNER" | "ADMIN" | "MEMBER"
  organizationId: string
  organizationName: string
  organizations?: Array<{
    id: string
    name: string
    role: "OWNER" | "ADMIN" | "MEMBER"
    isPrimary?: boolean
  }>
  avatar?: string
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
  updateUser: (userData: Partial<User>) => void
  refreshUser: () => Promise<void>
  switchOrganization: (organizationId: string) => Promise<{ success: boolean; error?: string }>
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
  const [isClient, setIsClient] = useState(false)

  // Prevent hydration mismatch by only accessing localStorage on client
  useEffect(() => {
    setIsClient(true)
  }, [])

  // Check for existing session on mount
  useEffect(() => {
    if (!isClient) return
    
    const checkAuth = async () => {
      console.log('AuthContext: Starting auth check at:', new Date().toISOString())
      try {
        // First, try to validate session with server (this checks HTTP-only cookies)
        try {
          console.log('AuthContext: Checking server session...')
          const response = await fetch('/api/profile/me', {
            method: 'GET',
            credentials: 'include', // Include HTTP-only cookies
            cache: 'no-store',
            headers: {
              'Cache-Control': 'no-cache'
            }
          })

          if (response.ok) {
            const data = await response.json()
            if (data.success && data.user) {
              // Server session is valid, use fresh data
              console.log('AuthContext: Server session valid, user authenticated:', {
                email: data.user.email,
                role: data.user.role,
                timestamp: new Date().toISOString()
              })
              setUser(data.user)
              localStorage.setItem("central-fleet-user", JSON.stringify(data.user))
              setIsLoading(false)
              return
            } else {
              console.warn('AuthContext: Server response missing user data:', data)
            }
          } else {
            console.warn('AuthContext: Server session check failed:', {
              status: response.status,
              statusText: response.statusText,
              url: response.url
            })
          }
        } catch (serverError) {
          console.error("AuthContext: Server session check failed:", {
            error: serverError instanceof Error ? serverError.message : 'Unknown error',
            timestamp: new Date().toISOString()
          })
        }

        // If server session failed, check localStorage for fallback (client-side only)
        const storedUser = typeof window !== 'undefined' ? localStorage.getItem("central-fleet-user") : null
        const storedToken = typeof window !== 'undefined' ? localStorage.getItem("central-fleet-token") : null

        if (storedUser && storedToken) {
          console.log("AuthContext: Using stored user data as fallback")
          try {
            const userData = JSON.parse(storedUser)
            setUser(userData)
            console.log('AuthContext: Fallback authentication successful for:', userData.email)
          } catch (parseError) {
            console.error('AuthContext: Failed to parse stored user data:', parseError)
            if (typeof window !== 'undefined') {
              localStorage.removeItem("central-fleet-user")
              localStorage.removeItem("central-fleet-token")
            }
            setUser(null)
          }
        } else {
          console.log("AuthContext: No valid session found, user not authenticated")
          setUser(null)
        }
      } catch (error) {
        console.error("AuthContext: Auth check failed:", {
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
          timestamp: new Date().toISOString()
        })
        // Clear invalid data (client-side only)
        if (typeof window !== 'undefined') {
          localStorage.removeItem("central-fleet-user")
          localStorage.removeItem("central-fleet-token")
        }
        setUser(null)
      } finally {
        console.log('AuthContext: Auth check complete at:', new Date().toISOString())
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [isClient])

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string; user?: any }> => {
    try {
      console.log('AuthContext: Starting login for:', email, 'at:', new Date().toISOString())
      setIsLoading(true)

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache'
        },
        credentials: 'include', // Critical for HTTP-only cookies
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        console.log('AuthContext: Login successful:', {
          email: data.user.email,
          role: data.user.role,
          timestamp: new Date().toISOString(),
          hasToken: !!data.token
        })
        // Store user and token (client-side only)
        if (typeof window !== 'undefined') {
          localStorage.setItem("central-fleet-user", JSON.stringify(data.user))
          if (data.token) {
            localStorage.setItem("central-fleet-token", data.token)
          }
        }

        setUser(data.user)
        
        // Add a small delay to ensure cookie is properly set before checking server session
        await new Promise(resolve => setTimeout(resolve, 500))

        // Immediately hydrate full user profile (including organizations list)
        // so organization switcher is available right after first login.
        try {
          const profileResponse = await fetch('/api/profile/me', {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache' }
          })
          if (profileResponse.ok) {
            const profileData = await profileResponse.json()
            if (profileData.success && profileData.user) {
              setUser(profileData.user)
              if (typeof window !== 'undefined') {
                localStorage.setItem("central-fleet-user", JSON.stringify(profileData.user))
              }
            }
          }
        } catch (profileError) {
          console.warn('AuthContext: Profile hydration after login failed:', profileError)
          // Non-blocking: keep login successful with initial payload.
        }
        
        return { success: true, user: data.user }
      } else {
        const errorMessage = data.error || "Login failed"
        console.error('AuthContext: Login failed:', {
          status: response.status,
          error: errorMessage,
          timestamp: new Date().toISOString()
        })
        return { success: false, error: errorMessage }
      }
    } catch (error) {
      console.error('AuthContext: Login error:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        timestamp: new Date().toISOString()
      })
      return { success: false, error: "Network error. Please check your connection and try again." }
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    console.log('AuthContext: Logging out user')
    
    try {
      // Call the logout API to clear HTTP-only cookie
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include', // Include cookies for clearing
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (response.ok) {
        console.log('AuthContext: Server logout successful')
      } else {
        console.warn('AuthContext: Server logout failed, but continuing with client logout')
      }
    } catch (error) {
      console.error('AuthContext: Error calling logout API:', error)
      // Continue with client-side logout even if server call fails
    }

    // Clear client-side storage
    if (typeof window !== 'undefined') {
      localStorage.removeItem("central-fleet-user")
      localStorage.removeItem("central-fleet-token")
    }
    
    setUser(null)
    // Don't redirect here - let the component handle it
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

  const refreshUser = async () => {
    try {
      setIsLoading(true)
      
      const response = await fetch('/api/profile/me', {
        method: 'GET',
        credentials: 'include', // Include cookies
        cache: 'no-store',
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success && data.user) {
          setUser(data.user)
          if (typeof window !== 'undefined') {
            localStorage.setItem("central-fleet-user", JSON.stringify(data.user))
          }
        }
      }
    } catch (error) {
      console.error('Failed to refresh user:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const switchOrganization = async (organizationId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch('/api/profile/organization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ organizationId }),
      })

      const data = await response.json()
      if (!response.ok || !data.success) {
        return { success: false, error: data.error || 'Failed to switch organization' }
      }

      await refreshUser()
      return { success: true }
    } catch (error) {
      console.error('Failed to switch organization:', error)
      return { success: false, error: 'Failed to switch organization' }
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
    switchOrganization,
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
