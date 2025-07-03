"use client"

import React, { useState } from 'react'
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  FileText,
  Settings,
  Users,
  Package,
  BarChart3,
  Bell,
  Search,
  Menu,
  X,
  Shield,
  DollarSign,
  Truck,
  ClipboardList,
  UserCheck,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  Receipt,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

interface AdminLayoutProps {
  children: React.ReactNode
  currentPage?: string
}

export default function AdminLayout({ children, currentPage }: AdminLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const pathname = usePathname()

  const adminNavItems = [
    {
      name: "Dashboard",
      href: "/admin",
      icon: BarChart3,
      description: "Overview & Analytics"
    },
    {
      name: "Quotes Management",
      href: "/admin/quotes",
      icon: FileText,
      description: "Manage all quotes",
      badge: "12" // Could be dynamic
    },
    {
      name: "Orders Management", 
      href: "/admin/orders",
      icon: Package,
      description: "Track all orders"
    },
    {
      name: "Invoice Management",
      href: "/admin/invoices",
      icon: Receipt,
      description: "Manage billing & payments"
    },
    {
      name: "Users Management",
      href: "/admin/users",
      icon: Users,
      description: "Manage customers"
    },
    {
      name: "Carriers Management",
      href: "/admin/carriers",
      icon: Truck,
      description: "Manage carriers"
    },
    {
      name: "Reports",
      href: "/admin/reports",
      icon: TrendingUp,
      description: "Analytics & Reports"
    },
    {
      name: "Settings",
      href: "/admin/settings",
      icon: Settings,
      description: "System settings"
    }
  ]

  const quickStats = [
    { label: "Pending Quotes", value: "8", icon: ClipboardList, color: "text-orange-600 bg-orange-100" },
    { label: "Active Orders", value: "24", icon: Package, color: "text-blue-600 bg-blue-100" },
    { label: "Revenue", value: "$45.2K", icon: DollarSign, color: "text-green-600 bg-green-100" },
    { label: "Alerts", value: "3", icon: AlertTriangle, color: "text-red-600 bg-red-100" }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </Button>
            
            <div className="flex items-center space-x-3">
              <div className="h-8 w-8 bg-red-600 rounded-lg flex items-center justify-center">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">Admin Panel</h1>
                <p className="text-xs text-gray-500">Central Fleet Management</p>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="hidden md:flex items-center space-x-6">
            {quickStats.map((stat) => {
              const Icon = stat.icon
              return (
                <div key={stat.label} className="flex items-center space-x-2">
                  <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${stat.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{stat.value}</p>
                    <p className="text-xs text-gray-500">{stat.label}</p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* User Menu */}
          <div className="flex items-center space-x-3">
            <Button variant="ghost" size="sm">
              <Bell className="h-5 w-5" />
            </Button>
            <div className="flex items-center space-x-2">
              <div className="h-8 w-8 bg-blue-600 rounded-full flex items-center justify-center">
                <UserCheck className="h-4 w-4 text-white" />
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-medium text-gray-900">Admin User</p>
                <p className="text-xs text-gray-500">Administrator</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`
          fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
          <div className="flex flex-col h-full pt-16 lg:pt-0">
            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-2">
              <div className="mb-6">
                <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Administration
                </h2>
                
                {adminNavItems.map((item) => {
                  const Icon = item.icon
                  const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
                  
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`
                        flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors
                        ${isActive 
                          ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-700' 
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                        }
                      `}
                    >
                      <div className="flex items-center space-x-3">
                        <Icon className="h-5 w-5" />
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="text-xs text-gray-500">{item.description}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        {item.badge && (
                          <Badge variant="secondary" className="text-xs">
                            {item.badge}
                          </Badge>
                        )}
                        <ChevronRight className="h-4 w-4" />
                      </div>
                    </Link>
                  )
                })}
              </div>
            </nav>

            {/* Admin Info */}
            <div className="p-4 border-t border-gray-200">
              <div className="bg-blue-50 rounded-lg p-3">
                <div className="flex items-center space-x-2 mb-2">
                  <Shield className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">Admin Mode</span>
                </div>
                <p className="text-xs text-blue-700">
                  You have full administrative access to manage the system.
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Sidebar Overlay */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 z-20 bg-black bg-opacity-50 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 lg:ml-0">
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}