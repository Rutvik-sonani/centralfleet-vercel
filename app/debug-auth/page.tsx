"use client"

import { useAuth } from "@/contexts/auth-context"
import { useState, useEffect } from "react"

export default function DebugAuthPage() {
  const { user, isAuthenticated, isLoading } = useAuth()
  const [serverAuth, setServerAuth] = useState<any>(null)
  const [localStorage, setLocalStorage] = useState<any>(null)

  useEffect(() => {
    // Check server auth
    fetch('/api/profile/me', { credentials: 'include' })
      .then(res => res.json())
      .then(data => setServerAuth(data))
      .catch(err => setServerAuth({ error: err.message }))

    // Check localStorage
    const storedUser = window.localStorage.getItem("central-fleet-user")
    const storedToken = window.localStorage.getItem("central-fleet-token")
    setLocalStorage({
      user: storedUser ? JSON.parse(storedUser) : null,
      token: storedToken ? storedToken.substring(0, 20) + '...' : null
    })
  }, [])

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>🔍 Authentication Debug</h1>
      
      <div style={{ background: '#f5f5f5', padding: '15px', margin: '10px 0', borderRadius: '5px' }}>
        <h3>Auth Context State:</h3>
        <p><strong>isLoading:</strong> {isLoading.toString()}</p>
        <p><strong>isAuthenticated:</strong> {isAuthenticated.toString()}</p>
        <p><strong>user:</strong> {user ? JSON.stringify(user, null, 2) : 'null'}</p>
      </div>

      <div style={{ background: '#f0f8ff', padding: '15px', margin: '10px 0', borderRadius: '5px' }}>
        <h3>Server Auth Check:</h3>
        <pre>{JSON.stringify(serverAuth, null, 2)}</pre>
      </div>

      <div style={{ background: '#fff8f0', padding: '15px', margin: '10px 0', borderRadius: '5px' }}>
        <h3>localStorage Data:</h3>
        <pre>{JSON.stringify(localStorage, null, 2)}</pre>
      </div>

      <div style={{ background: '#f0fff0', padding: '15px', margin: '10px 0', borderRadius: '5px' }}>
        <h3>Cookies:</h3>
        <p>{document.cookie || 'No cookies found'}</p>
      </div>

      <div style={{ margin: '20px 0' }}>
        <button onClick={() => window.location.reload()}>🔄 Refresh</button>
        <button onClick={() => {
          window.localStorage.clear()
          window.location.reload()
        }} style={{ marginLeft: '10px' }}>🗑️ Clear localStorage</button>
      </div>
    </div>
  )
}