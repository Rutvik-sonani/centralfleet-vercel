"use client"

import { useState, useEffect, useCallback } from "react"

interface Update {
  id: string
  type: "order_status" | "payment" | "notification" | "system"
  data: any
  timestamp: string
}

interface UseRealTimeUpdatesOptions {
  enabled?: boolean
  interval?: number
  onUpdate?: (update: Update) => void
}

export function useRealTimeUpdates({
  enabled = true,
  interval = 30000, // 30 seconds
  onUpdate,
}: UseRealTimeUpdatesOptions = {}) {
  const [isConnected, setIsConnected] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const [updateCount, setUpdateCount] = useState(0)

  // Simulate real-time updates
  const checkForUpdates = useCallback(async () => {
    if (!enabled) return

    try {
      // Simulate API call to check for updates
      const hasUpdates = Math.random() > 0.7 // 30% chance of updates

      if (hasUpdates) {
        const mockUpdate: Update = {
          id: `update-${Date.now()}`,
          type: ["order_status", "payment", "notification"][Math.floor(Math.random() * 3)] as any,
          data: {
            orderId: `CF-2025-00${Math.floor(Math.random() * 1000)}`,
            message: "Status updated",
          },
          timestamp: new Date().toISOString(),
        }

        setLastUpdate(new Date())
        setUpdateCount((prev) => prev + 1)

        if (onUpdate) {
          onUpdate(mockUpdate)
        }
      }

      setIsConnected(true)
    } catch (error) {
      console.error("Failed to check for updates:", error)
      setIsConnected(false)
    }
  }, [enabled, onUpdate])

  useEffect(() => {
    if (!enabled) return

    // Initial check
    checkForUpdates()

    // Set up polling
    const intervalId = setInterval(checkForUpdates, interval)

    return () => clearInterval(intervalId)
  }, [enabled, interval, checkForUpdates])

  // Simulate connection status
  useEffect(() => {
    const connectionCheck = setInterval(() => {
      setIsConnected(navigator.onLine)
    }, 5000)

    return () => clearInterval(connectionCheck)
  }, [])

  return {
    isConnected,
    lastUpdate,
    updateCount,
    refresh: checkForUpdates,
  }
}

// Real-time status indicator component
interface RealTimeStatusProps {
  isConnected: boolean
  lastUpdate: Date | null
  className?: string
}

export function RealTimeStatus({ isConnected, lastUpdate, className = "" }: RealTimeStatusProps) {
  const getStatusText = () => {
    if (!isConnected) return "Offline"
    if (!lastUpdate) return "Connecting..."

    const timeDiff = Date.now() - lastUpdate.getTime()
    const minutes = Math.floor(timeDiff / 60000)

    if (minutes < 1) return "Just updated"
    if (minutes === 1) return "1 minute ago"
    return `${minutes} minutes ago`
  }

  const getStatusColor = () => {
    if (!isConnected) return "text-red-600 bg-red-100"
    if (!lastUpdate) return "text-yellow-600 bg-yellow-100"

    const timeDiff = Date.now() - lastUpdate.getTime()
    const minutes = Math.floor(timeDiff / 60000)

    if (minutes < 2) return "text-green-600 bg-green-100"
    if (minutes < 5) return "text-yellow-600 bg-yellow-100"
    return "text-red-600 bg-red-100"
  }

  return (
    <div className={`flex items-center space-x-2 text-xs ${className}`}>
      <div
        className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"} ${isConnected ? "animate-pulse" : ""}`}
      />
      <span className={`px-2 py-1 rounded-full ${getStatusColor()}`}>{getStatusText()}</span>
    </div>
  )
}
