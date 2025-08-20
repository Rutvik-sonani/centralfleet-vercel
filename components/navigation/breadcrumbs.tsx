"use client"

import Link from "next/link"
import { ChevronRight, Home } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"

interface BreadcrumbItem {
  label: string
  href: string
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[]
}

export default function Breadcrumbs({ items }: BreadcrumbsProps) {
  const { user } = useAuth()
  const isAdmin = user?.role === "ADMIN"
  
  // Function to adjust href based on user role
  const getAdjustedHref = (href: string) => {
    if (!isAdmin) return href
    
    // If user is admin, add /admin prefix to non-admin routes
    if (href.startsWith('/') && !href.startsWith('/admin') && href !== '/dashboard') {
      return `/admin${href}`
    }
    
    return href
  }

  // Adjust dashboard link based on user role
  const dashboardHref = isAdmin ? "/admin" : "/dashboard"

  return (
    <nav className="flex items-center space-x-2 text-sm text-gray-500">
      <Link href={dashboardHref} className="flex items-center hover:text-gray-700 transition-colors">
        <Home className="h-4 w-4 mr-1" />
        <span>Dashboard</span>
      </Link>
      {items.map((item, index) => (
        <div key={item.href} className="flex items-center space-x-2">
          <ChevronRight className="h-4 w-4" />
          {index === items.length - 1 ? (
            <span className="font-medium text-gray-900">{item.label}</span>
          ) : (
            <Link href={getAdjustedHref(item.href)} className="hover:text-gray-700 transition-colors">
              {item.label}
            </Link>
          )}
        </div>
      ))}
    </nav>
  )
}
