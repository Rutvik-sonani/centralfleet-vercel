"use client"

import { useAuth } from "@/contexts/auth-context"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

export function AdminProtectionTest() {
  const { user, isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const [testResult, setTestResult] = useState<string>("")

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        setTestResult("❌ Not authenticated - should redirect to login")
      } else if (user?.role !== 'ADMIN') {
        setTestResult("🔄 Non-admin user detected - should redirect to dashboard")
        // This should trigger redirect in ImprovedAdminProtectedRoute
      } else {
        setTestResult("✅ Admin user - access granted")
      }
    }
  }, [user, isAuthenticated, isLoading])

  const testApiAccess = async () => {
    try {
      const response = await fetch('/api/admin/quotes?stats=true')
      const data = await response.json()
      
      if (response.ok) {
        setTestResult(prev => prev + "\n✅ API access granted")
      } else if (response.status === 401) {
        setTestResult(prev => prev + "\n❌ API returned 401 - not authenticated")
      } else if (response.status === 403) {
        setTestResult(prev => prev + "\n🔄 API returned 403 - non-admin user")
      } else {
        setTestResult(prev => prev + `\n❌ API error: ${response.status}`)
      }
    } catch (error) {
      setTestResult(prev => prev + `\n❌ API test failed: ${error}`)
    }
  }

  if (isLoading) {
    return <div>Loading auth test...</div>
  }

  return (
    <div className="p-4 border rounded-lg bg-gray-50 max-w-md">
      <h3 className="font-bold mb-2">Admin Protection Test</h3>
      <div className="space-y-2 text-sm">
        <div>User: {user ? `${user.firstName} ${user.lastName}` : 'Not logged in'}</div>
        <div>Role: {user?.role || 'None'}</div>
        <div>Authenticated: {isAuthenticated ? 'Yes' : 'No'}</div>
      </div>
      
      <div className="mt-4">
        <button 
          onClick={testApiAccess}
          className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
        >
          Test API Access
        </button>
      </div>
      
      <div className="mt-4 p-2 bg-white rounded border text-xs whitespace-pre-wrap">
        {testResult || "Click 'Test API Access' to test"}
      </div>
    </div>
  )
}