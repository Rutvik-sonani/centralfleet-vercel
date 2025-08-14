"use client"

import type React from "react"
import { createContext, useContext, useState, useCallback } from "react"
import { Toaster } from "@/components/ui/sonner"

interface Notification {
  id: string
  title: string
  description?: string
  type: "success" | "error" | "warning" | "info"
  duration?: number
}

interface NotificationContextType {
  showNotification: (notification: Omit<Notification, "id">) => void
  showSuccess: (title: string, description?: string) => void
  showError: (title: string, description?: string) => void
  showWarning: (title: string, description?: string) => void
  showInfo: (title: string, description?: string) => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([])

  const showNotification = useCallback((notification: Omit<Notification, "id">) => {
    const id = Math.random().toString(36).substr(2, 9)
    const newNotification = { ...notification, id }
    setNotifications(prev => [...prev, newNotification])
  }, [])

  const showSuccess = useCallback((title: string, description?: string) => {
    showNotification({
      title,
      description,
      type: "success",
      duration: 5000
    })
  }, [showNotification])

  const showError = useCallback((title: string, description?: string) => {
    showNotification({
      title,
      description,
      type: "error",
      duration: 7000
    })
  }, [showNotification])

  const showWarning = useCallback((title: string, description?: string) => {
    showNotification({
      title,
      description,
      type: "warning",
      duration: 6000
    })
  }, [showNotification])

  const showInfo = useCallback((title: string, description?: string) => {
    showNotification({
      title,
      description,
      type: "info",
      duration: 5000
    })
  }, [showNotification])

  const value = {
    showNotification,
    showSuccess,
    showError,
    showWarning,
    showInfo
  }

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Toaster />
    </NotificationContext.Provider>
  )
}

export function useNotification() {
  const context = useContext(NotificationContext)
  if (context === undefined) {
    throw new Error("useNotification must be used within a NotificationProvider")
  }
  return context
}
