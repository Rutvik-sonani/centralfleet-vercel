"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useTouchInteractions, useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { X } from "lucide-react"

// Hook for enhanced mobile interactions
function useMobileOptimizations() {
  const isMobile = useIsMobile()
  const touchInteractions = useTouchInteractions()
  const [isScrolling, setIsScrolling] = useState(false)
  
  useEffect(() => {
    let timeoutId: NodeJS.Timeout
    
    const handleScroll = () => {
      setIsScrolling(true)
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => setIsScrolling(false), 150)
    }
    
    if (isMobile) {
      window.addEventListener('scroll', handleScroll, { passive: true })
      return () => {
        window.removeEventListener('scroll', handleScroll)
        clearTimeout(timeoutId)
      }
    }
  }, [isMobile])
  
  return {
    isMobile,
    isScrolling,
    ...touchInteractions,
  }
}

// Mobile-optimized container
interface MobileContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  enableSwipe?: boolean
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
}

function MobileContainer({
  children,
  className,
  enableSwipe = false,
  onSwipeLeft,
  onSwipeRight,
  ...props
}: MobileContainerProps) {
  const { isMobile, handleTouchStart, handleTouchMove, handleTouchEnd } = useMobileOptimizations()
  
  const handleTouchEndWithCallback = () => {
    if (!enableSwipe) return
    
    const result = handleTouchEnd()
    if (result?.isLeftSwipe && onSwipeLeft) {
      onSwipeLeft()
    } else if (result?.isRightSwipe && onSwipeRight) {
      onSwipeRight()
    }
  }
  
  return (
    <div
      className={cn(
        "relative w-full",
        isMobile && "touch-pan-y",
        className
      )}
      onTouchStart={enableSwipe ? handleTouchStart : undefined}
      onTouchMove={enableSwipe ? handleTouchMove : undefined}
      onTouchEnd={enableSwipe ? handleTouchEndWithCallback : undefined}
      {...props}
    >
      {children}
    </div>
  )
}

// Mobile-optimized touch target
interface TouchTargetProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  size?: "sm" | "md" | "lg"
}

function TouchTarget({
  children,
  className,
  size = "md",
  ...props
}: TouchTargetProps) {
  const { isMobile } = useMobileOptimizations()
  
  const sizeClasses = {
    sm: isMobile ? "min-h-[40px] min-w-[40px]" : "min-h-[32px] min-w-[32px]",
    md: isMobile ? "min-h-[44px] min-w-[44px]" : "min-h-[36px] min-w-[36px]",
    lg: isMobile ? "min-h-[48px] min-w-[48px]" : "min-h-[40px] min-w-[40px]",
  }
  
  return (
    <button
      className={cn(
        "relative flex items-center justify-center rounded-md transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:pointer-events-none disabled:opacity-50",
        sizeClasses[size],
        isMobile && "active:scale-95 active:bg-accent/20",
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

// Mobile-optimized scroll area
interface MobileScrollAreaProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  showScrollIndicator?: boolean
}

function MobileScrollArea({
  children,
  className,
  showScrollIndicator = true,
  ...props
}: MobileScrollAreaProps) {
  const { isMobile, isScrolling } = useMobileOptimizations()
  const [scrollTop, setScrollTop] = useState(0)
  const [scrollHeight, setScrollHeight] = useState(0)
  const [clientHeight, setClientHeight] = useState(0)
  
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const element = e.currentTarget
    setScrollTop(element.scrollTop)
    setScrollHeight(element.scrollHeight)
    setClientHeight(element.clientHeight)
  }
  
  const scrollPercentage = scrollHeight > clientHeight 
    ? (scrollTop / (scrollHeight - clientHeight)) * 100 
    : 0
  
  return (
    <div className="relative">
      <div
        className={cn(
          "overflow-auto",
          isMobile && "overscroll-contain",
          className
        )}
        onScroll={handleScroll}
        {...props}
      >
        {children}
      </div>
      
      {/* Mobile scroll indicator */}
      {isMobile && showScrollIndicator && scrollHeight > clientHeight && (
        <div
          className={cn(
            "absolute right-1 top-2 bottom-2 w-1 bg-border/20 rounded-full transition-opacity",
            isScrolling ? "opacity-100" : "opacity-0"
          )}
        >
          <div
            className="w-full bg-foreground/40 rounded-full transition-all duration-150"
            style={{
              height: `${(clientHeight / scrollHeight) * 100}%`,
              transform: `translateY(${scrollPercentage}%)`,
            }}
          />
        </div>
      )}
    </div>
  )
}

// Mobile-optimized list item
interface MobileListItemProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  interactive?: boolean
  onTap?: () => void
}

function MobileListItem({
  children,
  className,
  interactive = false,
  onTap,
  ...props
}: MobileListItemProps) {
  const { isMobile } = useMobileOptimizations()
  
  const Component = interactive ? "button" : "div"
  
  return (
    <Component
      className={cn(
        "w-full text-left",
        isMobile && interactive && [
          "min-h-[56px] px-4 py-3",
          "active:bg-accent/10 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        ],
        !isMobile && interactive && [
          "min-h-[44px] px-3 py-2",
          "hover:bg-accent/5"
        ],
        className
      )}
      onClick={interactive ? onTap : undefined}
      {...props}
    >
      {children}
    </Component>
  )
}

// Mobile-optimized input field
interface MobileInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

function MobileInput({
  className,
  label,
  error,
  ...props
}: MobileInputProps) {
  const { isMobile } = useMobileOptimizations()
  
  return (
    <div className="space-y-1">
      {label && (
        <label className={cn(
          "block text-sm font-medium text-foreground",
          isMobile && "text-base"
        )}>
          {label}
        </label>
      )}
      <input
        className={cn(
          "flex w-full rounded-md border border-input bg-background px-3 py-2",
          "text-sm ring-offset-background file:border-0 file:bg-transparent",
          "file:text-sm file:font-medium placeholder:text-muted-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          isMobile && [
            "min-h-[44px] text-base px-4 py-3",
            "rounded-lg"
          ],
          error && "border-destructive focus-visible:ring-destructive",
          className
        )}
        {...props}
      />
      {error && (
        <p className={cn(
          "text-sm text-destructive",
          isMobile && "text-base"
        )}>
          {error}
        </p>
      )}
    </div>
  )
}

// Mobile safe area utilities
function useSafeArea() {
  const [safeArea, setSafeArea] = useState({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  })
  
  useEffect(() => {
    const updateSafeArea = () => {
      const style = getComputedStyle(document.documentElement)
      setSafeArea({
        top: parseInt(style.getPropertyValue('env(safe-area-inset-top)') || '0'),
        bottom: parseInt(style.getPropertyValue('env(safe-area-inset-bottom)') || '0'),
        left: parseInt(style.getPropertyValue('env(safe-area-inset-left)') || '0'),
        right: parseInt(style.getPropertyValue('env(safe-area-inset-right)') || '0'),
      })
    }
    
    updateSafeArea()
    window.addEventListener('resize', updateSafeArea)
    window.addEventListener('orientationchange', updateSafeArea)
    
    return () => {
      window.removeEventListener('resize', updateSafeArea)
      window.removeEventListener('orientationchange', updateSafeArea)
    }
  }, [])
  
  return safeArea
}

// Mobile-optimized modal/sheet
interface MobileSheetProps {
  isOpen: boolean
  onClose: () => void
  children: React.ReactNode
  title?: string
}

function MobileSheet({ isOpen, onClose, children, title }: MobileSheetProps) {
  const { isMobile } = useMobileOptimizations()
  const safeArea = useSafeArea()
  
  if (!isOpen) return null
  
  return (
    <div
      className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 bg-background",
          "rounded-t-2xl border-t shadow-lg",
          isMobile && "animate-in slide-in-from-bottom duration-300"
        )}
        style={{ paddingBottom: safeArea.bottom }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="mx-auto mt-3 h-1 w-12 rounded-full bg-muted" />
        
        {/* Header */}
        {title && (
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <h2 className="text-lg font-semibold">{title}</h2>
            <TouchTarget
              onClick={onClose}
              className="p-1 hover:bg-gray-100 rounded-full"
              size="sm"
            >
              <X className="h-5 w-5 text-gray-500" />
            </TouchTarget>
          </div>
        )}
        
        {/* Content */}
        <div className="max-h-[80vh] overflow-auto p-4">
          {children}
        </div>
      </div>
    </div>
  )
}

export {
  useIsMobile,
  useMobileOptimizations,
  MobileContainer,
  TouchTarget,
  MobileScrollArea,
  MobileListItem,
  MobileInput,
  useSafeArea,
  MobileSheet,
}