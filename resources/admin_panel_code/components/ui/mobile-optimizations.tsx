"use client"

import type React from "react"

import { useEffect, useState } from "react"

// Hook to detect mobile device
export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkDevice = () => {
      setIsMobile(window.innerWidth < 768)
    }

    checkDevice()
    window.addEventListener("resize", checkDevice)

    return () => window.removeEventListener("resize", checkDevice)
  }, [])

  return isMobile
}

// Hook for touch interactions
export function useTouchInteractions() {
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null)
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(null)

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null)
    setTouchStart({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY,
    })
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd({
      x: e.targetTouches[0].clientX,
      y: e.targetTouches[0].clientY,
    })
  }

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return

    const distanceX = touchStart.x - touchEnd.x
    const distanceY = touchStart.y - touchEnd.y
    const isLeftSwipe = distanceX > 50
    const isRightSwipe = distanceX < -50
    const isUpSwipe = distanceY > 50
    const isDownSwipe = distanceY < -50

    return {
      isLeftSwipe,
      isRightSwipe,
      isUpSwipe,
      isDownSwipe,
      distanceX,
      distanceY,
    }
  }

  return {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  }
}

// Mobile-optimized button component
interface MobileButtonProps {
  children: React.ReactNode
  onClick?: () => void
  variant?: "primary" | "secondary" | "ghost"
  size?: "sm" | "md" | "lg"
  className?: string
  disabled?: boolean
}

export function MobileButton({
  children,
  onClick,
  variant = "primary",
  size = "md",
  className = "",
  disabled = false,
}: MobileButtonProps) {
  const [isPressed, setIsPressed] = useState(false)

  const baseClasses =
    "transition-all duration-150 font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2"

  const variantClasses = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500 active:bg-blue-800",
    secondary: "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-blue-500 active:bg-gray-100",
    ghost: "text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:ring-blue-500 active:bg-gray-200",
  }

  const sizeClasses = {
    sm: "px-3 py-2 text-sm min-h-[36px]",
    md: "px-4 py-3 text-base min-h-[44px]",
    lg: "px-6 py-4 text-lg min-h-[52px]",
  }

  const disabledClasses = disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
  const pressedClasses = isPressed && !disabled ? "scale-95" : "scale-100"

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${disabledClasses} ${pressedClasses} ${className}`}
      onClick={onClick}
      disabled={disabled}
      onTouchStart={() => setIsPressed(true)}
      onTouchEnd={() => setIsPressed(false)}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onMouseLeave={() => setIsPressed(false)}
    >
      {children}
    </button>
  )
}

// Mobile-optimized card component with touch feedback
interface MobileCardProps {
  children: React.ReactNode
  onClick?: () => void
  className?: string
  hoverable?: boolean
}

export function MobileCard({ children, onClick, className = "", hoverable = false }: MobileCardProps) {
  const [isPressed, setIsPressed] = useState(false)

  const baseClasses = "bg-white rounded-xl border border-gray-200 shadow-sm transition-all duration-200"
  const interactiveClasses = onClick || hoverable ? "cursor-pointer" : ""
  const hoverClasses = onClick || hoverable ? "hover:shadow-md active:shadow-lg" : ""
  const pressedClasses = isPressed ? "scale-[0.98]" : "scale-100"

  const handleTouchStart = () => {
    if (onClick || hoverable) {
      setIsPressed(true)
    }
  }

  const handleTouchEnd = () => {
    setIsPressed(false)
    if (onClick) {
      onClick()
    }
  }

  return (
    <div
      className={`${baseClasses} ${interactiveClasses} ${hoverClasses} ${pressedClasses} ${className}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleTouchStart}
      onMouseUp={handleTouchEnd}
      onMouseLeave={() => setIsPressed(false)}
      onClick={onClick}
    >
      {children}
    </div>
  )
}
