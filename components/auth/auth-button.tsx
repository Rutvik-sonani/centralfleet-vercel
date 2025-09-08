"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/auth-context"

interface AuthButtonProps {
  className?: string
  signInText?: string
  accessText?: string
  signInHref?: string
  accessHref?: string
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link"
  size?: "default" | "sm" | "lg" | "icon"
}

export function AuthButton({ 
  className = "",
  signInText = "Sign In",
  accessText = "Access",
  signInHref = "/login",
  accessHref = "/dashboard",
  variant = "default",
  size = "default"
}: AuthButtonProps) {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <Button 
        variant={variant} 
        size={size} 
        className={`${className} opacity-50`}
        disabled
      >
        Loading...
      </Button>
    )
  }

  return (
    <Link href={isAuthenticated ? accessHref : signInHref}>
      <Button 
        variant={variant} 
        size={size} 
        className={className}
      >
        {isAuthenticated ? accessText : signInText}
      </Button>
    </Link>
  )
}