"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Truck,
  LayoutDashboard,
  Package,
  FileText,
  Users,
  CreditCard,
  BarChart3,
  Settings,
  User,
  Phone,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Search,
  Bell,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  DollarSign,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"

interface EnhancedAdminLayoutProps {
  children: React.ReactNode
  currentPage?: string
}

interface NavigationItem {
  name: string
  href: string
  icon: React.ElementType
  id: string
  count?: number
  description?: string
}

export default function EnhancedAdminLayout({ 
  children, 
  currentPage = "dashboard" 
}: EnhancedAdminLayoutProps) {
  const { user, logout } = useAuth()
  const pathname = usePathname()
  
  // Enhanced state management
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearchFocused, setIsSearchFocused] = useState(false)

  // Enhanced navigation structure with real-time counts
  const navigation: NavigationItem[] = [
    {
      name: "Dashboard",
      href: "/admin",
      icon: LayoutDashboard,
      id: "dashboard",
      description: "Overview & Analytics"
    },
    {
      name: "Orders",
      href: "/admin/orders",
      icon: Package,
      id: "orders",
      count: 24,
      description: "Track all orders"
    },
    {
      name: "Quotes",
      href: "/admin/quotes",
      icon: FileText,
      id: "quotes",
      count: 12,
      description: "Manage all quotes"
    },
    {
      name: "Carriers",
      href: "/admin/carriers",
      icon: Truck,
      id: "carriers",
      count: 156,
      description: "Manage carriers"
    },
    // {
    //   name: "Rates",
    //   href: "/admin/rates",
    //   icon: DollarSign,
    //   id: "rates",
    //   count: 6,
    //   description: "Manage shipping rates"
    // },
    {
      name: "Customers",
      href: "/admin/customers",
      icon: Users,
      id: "customers",
      count: 89,
      description: "Manage customers"
    },
    {
      name: "Finance",
      href: "/admin/finance",
      icon: CreditCard,
      id: "finance",
      count: 8,
      description: "Billing & payments"
    },
    {
      name: "Analytics",
      href: "/admin/analytics",
      icon: BarChart3,
      id: "analytics",
      description: "Reports & insights"
    },
  ]

  // Handle responsive sidebar state
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileSidebarOpen(false)
      }
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.closest('[data-user-menu]')) {
        setIsUserMenuOpen(false)
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    if (confirm("Are you sure you want to log out?")) {
      await logout()
    }
  }

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Desktop Sidebar */}
      <div
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-30 transition-all duration-300 ease-out max-h-screen overflow-hidden ${
          isSidebarOpen ? "lg:w-72" : "lg:w-20"
        }`}
      >
        <div className="flex flex-col h-full bg-white border-r border-gray-200 shadow-sm">
          {/* Logo Section */}
          <div
            className={`flex items-center flex-shrink-0 px-6 py-8 transition-all duration-300 ${
              !isSidebarOpen ? "px-4" : ""
            }`}
          >
            <div className="relative">
              <div
                className={`bg-blue-600 p-3 rounded-lg shadow-sm transition-all duration-300 ${
                  !isSidebarOpen ? "p-2" : ""
                }`}
              >
                <Truck
                  className={`text-white transition-all duration-300 ${
                    !isSidebarOpen ? "h-5 w-5" : "h-6 w-6"
                  }`}
                />
              </div>
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-sm"></div>
            </div>
            {isSidebarOpen && (
              <div className="ml-4 transition-all duration-300">
                <h1 className="text-xl font-bold text-gray-900">Central Fleet</h1>
                <p className="text-sm text-gray-500">Admin Portal</p>
              </div>
            )}
          </div>

                      {/* Navigation */}
            <nav className="flex-1 px-4 py-2 space-y-2 overflow-y-auto min-h-0 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
            {navigation.map((item) => {
              const Icon = item.icon
              const isActive = currentPage === item.id || pathname.startsWith(item.href)
              
              return (
                <div key={item.name} className="relative group">
                  <Link
                    href={item.href}
                    className={`group flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 relative ${
                      isActive
                        ? "bg-blue-50 text-blue-700 shadow-sm"
                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm"
                    } ${!isSidebarOpen ? "justify-center" : ""}`}
                  >
                    <div className="relative">
                      <Icon
                        className={`flex-shrink-0 h-5 w-5 transition-colors duration-200 ${
                          isActive ? "text-blue-600" : "text-gray-400 group-hover:text-gray-600"
                        }`}
                      />
                      {!isSidebarOpen && item.count && (
                        <span className="absolute -top-2 -right-2 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white bg-red-500 rounded-full min-w-[18px] h-[18px]">
                          {item.count}
                        </span>
                      )}
                    </div>
                    {isSidebarOpen && (
                      <div className="ml-4 flex-1 flex items-center justify-between min-w-0">
                        <div className="min-w-0 flex-1">
                          <span className="truncate block">{item.name}</span>
                          {item.description && (
                            <p className="text-xs text-gray-500 mt-0.5 truncate">{item.description}</p>
                          )}
                        </div>
                        {item.count && (
                          <span
                            className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-bold transition-colors duration-200 flex-shrink-0 ${
                              isActive ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </div>
                    )}
                  </Link>

                  {/* Tooltip for collapsed state */}
                  {!isSidebarOpen && (
                    <div className="absolute left-full ml-4 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap z-50 shadow-lg">
                      <div className="font-medium">{item.name}</div>
                      {item.count && <div className="text-xs text-gray-300 mt-0.5">{item.count} items</div>}
                      <div className="absolute top-1/2 -left-1 transform -translate-y-1/2 w-2 h-2 bg-gray-900 rotate-45"></div>
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          {/* Bottom Section */}
          <div className="flex-shrink-0 p-4 space-y-2 mt-auto">
            {/* Settings */}
            <div className="relative group">
              <Link
                href="/admin/settings"
                className={`group flex items-center px-4 py-3 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm rounded-lg transition-all duration-200 ${
                  !isSidebarOpen ? "justify-center" : ""
                }`}
              >
                <Settings className="flex-shrink-0 h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors duration-200" />
                {isSidebarOpen && <span className="ml-4">Settings</span>}
              </Link>
              {!isSidebarOpen && (
                <div className="absolute left-full ml-4 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap z-50 shadow-lg">
                  Settings
                  <div className="absolute top-1/2 -left-1 transform -translate-y-1/2 w-2 h-2 bg-gray-900 rotate-45"></div>
                </div>
              )}
            </div>

            {/* Help */}
            <div className="relative group">
              <Link
                href="/admin/help"
                className={`group flex items-center px-4 py-3 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm rounded-lg transition-all duration-200 ${
                  !isSidebarOpen ? "justify-center" : ""
                }`}
              >
                <HelpCircle className="flex-shrink-0 h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors duration-200" />
                {isSidebarOpen && <span className="ml-4">Help & Support</span>}
              </Link>
              {!isSidebarOpen && (
                <div className="absolute left-full ml-4 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none whitespace-nowrap z-50 shadow-lg">
                  Help & Support
                  <div className="absolute top-1/2 -left-1 transform -translate-y-1/2 w-2 h-2 bg-gray-900 rotate-45"></div>
                </div>
              )}
            </div>

            {/* Collapse Button */}
            <div className="pt-3 border-t border-gray-200">
              <button
                onClick={toggleSidebar}
                className="w-full flex items-center justify-center px-3 py-2 text-xs font-medium text-gray-400 hover:text-gray-600 rounded-lg transition-colors duration-200"
                title={isSidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              >
                {isSidebarOpen ? (
                  <ChevronLeft className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Contact Info */}
            {isSidebarOpen && (
              <div className="bg-gray-50 rounded-lg p-4 mt-3 transition-all duration-300">
                <div className="flex items-center">
                  <div className="bg-green-100 p-2 rounded-lg mr-3">
                    <Phone className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-medium">24/7 Support</p>
                    <p className="text-sm font-bold text-gray-900">(514) 556-3597</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-gray-900/50" onClick={() => setIsMobileSidebarOpen(false)} />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white shadow-xl">
            <div className="absolute top-0 right-0 -mr-12 pt-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="ml-1 flex items-center justify-center h-10 w-10 rounded-full"
              >
                <X className="h-5 w-5 text-white" />
              </Button>
            </div>

            {/* Mobile content - simplified version of desktop sidebar */}
            <div className="flex-1 overflow-y-auto">
              <div className="flex items-center px-6 py-8 border-b border-gray-200">
                <div className="relative">
                  <div className="bg-blue-600 p-3 rounded-lg shadow-sm">
                    <Truck className="h-6 w-6 text-white" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-sm"></div>
                </div>
                <div className="ml-4">
                  <h1 className="text-xl font-bold text-gray-900">Central Fleet</h1>
                  <p className="text-sm text-gray-500">Admin Portal</p>
                </div>
              </div>

              <nav className="px-4 py-6 space-y-2">
                {navigation.map((item) => {
                  const Icon = item.icon
                  const isActive = currentPage === item.id || pathname.startsWith(item.href)
                  
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`group flex items-center px-4 py-3 text-base font-medium rounded-lg transition-all duration-200 ${
                        isActive
                          ? "bg-blue-50 text-blue-700 shadow-sm"
                          : "text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm"
                      }`}
                      onClick={() => setIsMobileSidebarOpen(false)}
                    >
                      <Icon
                        className={`mr-4 flex-shrink-0 h-5 w-5 transition-colors duration-200 ${
                          isActive ? "text-blue-600" : "text-gray-400 group-hover:text-gray-600"
                        }`}
                      />
                      <div className="flex-1 flex items-center justify-between">
                        <span>{item.name}</span>
                        {item.count && (
                          <span
                            className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-bold transition-colors duration-200 ${
                              isActive ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col transition-all duration-300 ease-out ${
          isSidebarOpen ? "lg:ml-72" : "lg:ml-20"
        }`}
      >
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40">
          <div className="px-6 py-4 lg:px-8">
            <div className="flex justify-between items-center">
              {/* Mobile menu button */}
              <div className="flex items-center lg:hidden">
                <Button variant="ghost" size="sm" onClick={() => setIsMobileSidebarOpen(true)}>
                  <Menu className="h-5 w-5" />
                </Button>
              </div>

              {/* Search Bar */}
              <div className="flex-1 max-w-2xl mx-4 lg:mx-0">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search orders, quotes, carriers, customers..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() => setIsSearchFocused(false)}
                    className={`block w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                      isSearchFocused ? 'bg-white' : ''
                    }`}
                  />
                  {searchQuery && (
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                      <button 
                        onClick={() => setSearchQuery("")} 
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Header Actions */}
              <div className="flex items-center space-x-3">
                {/* Notifications */}
                <Button variant="ghost" size="sm" className="relative">
                  <Bell className="h-5 w-5 text-gray-600" />
                  <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full"></span>
                </Button>

                {/* User Menu */}
                <div className="relative" data-user-menu>
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center space-x-3 text-sm bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 p-2 hover:bg-gray-50 transition-colors border border-gray-200"
                  >
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                      <span className="text-white font-bold text-sm">
                        {user?.firstName?.[0] || 'A'}
                        {user?.lastName?.[0] || 'U'}
                      </span>
                    </div>
                    <div className="hidden sm:block text-left">
                      <p className="text-sm font-medium text-gray-900">
                        {user?.firstName || 'Admin'} {user?.lastName || 'User'}
                      </p>
                      <p className="text-xs text-gray-500">Operations Manager</p>
                    </div>
                    <ChevronDown className="h-4 w-4 text-gray-400" />
                  </button>

                  {/* User Dropdown */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg border border-gray-200 shadow-lg py-2 z-50">
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-medium text-gray-900">
                          {user?.firstName || 'Admin'} {user?.lastName || 'User'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">{user?.email || 'admin@centralfleet.com'}</p>
                        <p className="text-xs text-blue-600 font-medium">Operations Manager</p>
                      </div>
                      <Link
                        href="/admin/profile"
                        className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 font-medium transition-colors"
                        onClick={() => setIsUserMenuOpen(false)}
                      >
                        <User className="h-4 w-4 mr-3 text-gray-400" />
                        Profile Settings
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 font-medium transition-colors"
                      >
                        <LogOut className="h-4 w-4 mr-3" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-6 py-8 lg:px-8 overflow-y-auto bg-gray-50">
          <div className="w-full space-y-8">{children}</div>
        </main>
      </div>
    </div>
  )
}