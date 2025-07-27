"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Truck, Loader2 } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"

export default function LoginPage() {
  const { login, isAuthenticated, isLoading: authLoading } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      window.location.href = "/dashboard"
    }
  }, [isAuthenticated, authLoading])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const result = await login(email, password)

      if (result.success) {
        // Redirect will happen automatically via useEffect
      } else {
        setError(result.error || "Login failed")
      }
    } catch (err) {
      setError("An unexpected error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDemoLogin = () => {
    setEmail("john.smith@dealership.com")
    setPassword("password123")
  }

  useEffect(() => {
    // Auto-login for demo purposes
    const autoLogin = async () => {
      const result = await login("john.smith@dealership.com", "password123")
      if (result.success) {
        window.location.href = "/dashboard"
      }
    }

    if (!isAuthenticated && !authLoading) {
      autoLogin()
    }
  }, [isAuthenticated, authLoading, login])

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-blue-600 p-3 rounded-xl">
                <Truck className="h-8 w-8 text-white" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Central Fleet</h1>
            <p className="text-gray-600 mt-1">Customer Portal</p>
            <p className="text-sm text-blue-600 font-medium">Trusted Transport</p>
            <div className="mt-8">
              <div className="bg-blue-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
              </div>
              <p className="text-gray-600">Logging you in automatically...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}
