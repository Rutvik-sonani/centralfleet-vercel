"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { Card, CardContent } from "@/components/ui/card"
import { Loader2, Shield, AlertTriangle } from "lucide-react"

interface ImprovedAdminProtectedRouteProps {
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function ImprovedAdminProtectedRoute({ children, fallback }: ImprovedAdminProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const [redirected, setRedirected] = useState(false)

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !redirected) {
      console.log('ImprovedAdminProtectedRoute: Redirecting to login (not authenticated)')
      setRedirected(true)
      router.replace("/login")
    }
  }, [isLoading, isAuthenticated, redirected, router])

  useEffect(() => {
    if (!isLoading && isAuthenticated && user && user.role !== "ADMIN" && !redirected) {
      console.log('ImprovedAdminProtectedRoute: Redirecting to dashboard (not admin)')
      setRedirected(true)
      router.replace("/dashboard")
    }
  }, [isLoading, isAuthenticated, user, redirected, router])

  if (isLoading) {
    return (
      fallback || (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 flex items-center justify-center">
          <Card className="w-full max-w-md shadow-2xl shadow-slate-200/50 border-0">
            <CardContent className="p-8 text-center">
              <div className="bg-gradient-to-br from-blue-100 to-indigo-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center shadow-lg shadow-blue-200/50">
                <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading Admin Panel...</h2>
              <p className="text-gray-600">Verifying your admin privileges</p>
            </CardContent>
          </Card>
        </div>
      )
    )
  }

  if (!isAuthenticated) {
    return (
      fallback || (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 flex items-center justify-center">
          <Card className="w-full max-w-md shadow-2xl shadow-slate-200/50 border-0">
            <CardContent className="p-8 text-center">
              <div className="bg-gradient-to-br from-red-100 to-red-200 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center shadow-lg shadow-red-200/50">
                <Shield className="h-8 w-8 text-red-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
              <p className="text-gray-600 mb-4">You need to be logged in to access the admin panel.</p>
              <p className="text-sm text-gray-500">Redirecting to login...</p>
            </CardContent>
          </Card>
        </div>
      )
    )
  }

  if (user && user.role !== "ADMIN") {
    return (
      fallback || (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 flex items-center justify-center">
          <Card className="w-full max-w-md shadow-2xl shadow-slate-200/50 border-0">
            <CardContent className="p-8 text-center">
              <div className="bg-gradient-to-br from-orange-100 to-yellow-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center shadow-lg shadow-orange-200/50">
                <AlertTriangle className="h-8 w-8 text-orange-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Admin Access Required</h2>
              <p className="text-gray-600 mb-4">You don't have permission to access the admin panel.</p>
              <p className="text-sm text-gray-500">Redirecting to dashboard...</p>
            </CardContent>
          </Card>
        </div>
      )
    )
  }

  return <>{children}</>
}
