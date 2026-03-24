"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import {
  Truck,
  LayoutDashboard,
  Package,
  FileText,
  User,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronDown,
  BarChart3,
  Phone,
  Search,
  Settings,
  HelpCircle,
  Users,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import ProtectedRoute from "@/components/auth/protected-route"
import NotificationsModal from "@/components/modals/notifications-modal"
import { fetchNotifications } from "@/lib/api-client"
import Chatbot from "@/components/ui/chatbot"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MobileContainer, TouchTarget, useMobileOptimizations } from "@/components/ui/mobile-optimizations"
import { useCustomerCounts } from "@/hooks/use-customer-counts"
import SearchResults from "@/components/ui/search-results"

interface DashboardLayoutProps {
  children: React.ReactNode
  currentPage?: string
}

export default function DashboardLayout({ children, currentPage = "dashboard" }: DashboardLayoutProps) {
  const { user, logout, switchOrganization } = useAuth()
  const router = useRouter()
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false)
  const [notificationCount, setNotificationCount] = useState(0)
  const [isChatbotOpen, setIsChatbotOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const { isMobile } = useMobileOptimizations()
  const { counts: customerCounts, loading: countsLoading } = useCustomerCounts()
  const [isSwitchingOrg, setIsSwitchingOrg] = useState(false)
  const lastRequestedOrgRef = useRef<string | null>(null)

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, id: "dashboard" },
    { name: "Quotes", href: "/quotes", icon: FileText, id: "quotes", count: countsLoading ? 0 : customerCounts.quotes },
    { name: "Orders", href: "/orders", icon: Package, id: "orders", count: countsLoading ? 0 : customerCounts.orders },
    { name: "Invoices", href: "/invoices", icon: FileText, id: "invoices", count: countsLoading ? 0 : customerCounts.invoices },
    { name: "Analytics", href: "/analytics", icon: BarChart3, id: "analytics" },
  ]

  const handleLogout = async () => {
    if (confirm("Are you sure you want to log out?")) {
      await logout()
    }
  }

  const handleOrganizationChange = async (orgId: string) => {
    if (!user || orgId === user.organizationId) return
    if (isSwitchingOrg || lastRequestedOrgRef.current === orgId) return
    lastRequestedOrgRef.current = orgId
    setIsSwitchingOrg(true)
    setIsUserMenuOpen(false)
    try {
      await switchOrganization(orgId)
      // Soft refresh keeps UX smooth and avoids double full-page reloads.
      router.refresh()
    } finally {
      setIsSwitchingOrg(false)
      lastRequestedOrgRef.current = null
    }
  }

  // Load notification count
  useEffect(() => {
    const loadNotificationCount = async () => {
      try {
        const result = await fetchNotifications({ status: 'unread' })
        if (result.success) {
          setNotificationCount(result.data?.length || 0)
        }
      } catch (error) {
        console.error('Failed to load notification count:', error)
        setNotificationCount(0)
      }
    }

    if (user) {
      loadNotificationCount()
    }
  }, [user])

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 flex">
        {/* Custom Fixed Sidebar - New_design Architecture */}
        <div className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-30 lg:w-72 transition-all duration-300 ease-out">
          <div className="flex flex-col flex-grow bg-white border-r border-gray-200 shadow-sm">
            {/* Logo Section - Pixel Perfect */}
            <div className="flex items-center flex-shrink-0 px-6 py-8 transition-all duration-300">
              <div className="relative">
                <div className="bg-blue-600 p-3 rounded-lg shadow-sm transition-all duration-300">
                  <Truck className="h-6 w-6 text-white transition-all duration-300" />
                </div>
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-sm"></div>
              </div>
              <div className="ml-4 transition-all duration-300">
                <h1 className="text-xl font-bold text-gray-900">Central Fleet</h1>
                <p className="text-sm text-gray-500">Customer Portal</p>
              </div>
            </div>

            {/* Navigation - Custom Implementation */}
            <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
              {navigation.map((item) => {
                const Icon = item.icon
                const isActive = currentPage === item.id
                return (
                  <div key={item.name} className="relative group">
                    <Link
                      href={item.href}
                      className={`group flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 relative ${
                        isActive
                          ? "bg-blue-50 text-blue-700 shadow-sm"
                          : "text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm"
                      }`}
                    >
                      <div className="relative">
                        <Icon
                          className={`flex-shrink-0 h-5 w-5 transition-colors duration-200 ${
                            isActive ? "text-blue-600" : "text-gray-400 group-hover:text-gray-600"
                          }`}
                        />
                      </div>
                      <div className="ml-4 flex-1 flex items-center justify-between">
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
                  </div>
                )
              })}
            </nav>

            {/* Bottom Section - Pixel Perfect */}
            <div className="flex-shrink-0 p-4 space-y-2">
              <div className="relative group">
                <Link
                  href="/profile"
                  className="group flex items-center px-4 py-3 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm rounded-lg transition-all duration-200"
                >
                  <Settings className="flex-shrink-0 h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors duration-200" />
                  <span className="ml-4">Settings</span>
                </Link>
              </div>

              <div className="relative group">
                <Link
                  href="/help"
                  className="group flex items-center px-4 py-3 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm rounded-lg transition-all duration-200"
                >
                  <HelpCircle className="flex-shrink-0 h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors duration-200" />
                  <span className="ml-4">Help & Support</span>
                </Link>
              </div>

              {/* Contact Info - Pixel Perfect */}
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
            </div>
          </div>
        </div>

        {/* Main Content Area - New_design Layout */}
        <div className="flex-1 flex flex-col lg:ml-72 transition-all duration-300 ease-out overflow-x-hidden">
          {/* Top Header - Pixel Perfect */}
          <header className="bg-white border-b border-gray-200 shadow-sm">
            <div className="px-6 py-4 lg:px-8">
              <div className="flex justify-between items-center">
                {/* Mobile menu button */}
                <div className="flex items-center lg:hidden">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setIsMobileSidebarOpen(true)}
                    className="h-10 w-10 p-0 hover:bg-gray-100 active:bg-gray-200 transition-colors"
                  >
                    <Menu className="h-6 w-6" />
                  </Button>
                </div>

                {/* Search Bar - Pixel Perfect */}
                <div className="flex-1 max-w-2xl mx-4 lg:mx-0">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Search className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      placeholder="Search orders, quotes, invoices..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onFocus={() => setIsSearchFocused(true)}
                      onBlur={() => {
                        // Delay hiding search results to allow clicking on results
                        setTimeout(() => setIsSearchFocused(false), 200)
                      }}
                      className="block w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    />
                    {searchQuery && (
                      <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                        <button 
                          onClick={() => {
                            setSearchQuery("")
                            setIsSearchFocused(false)
                          }} 
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                    
                    {/* Search Results Dropdown */}
                    <SearchResults
                      query={searchQuery}
                      isVisible={isSearchFocused && searchQuery.length >= 2}
                      onClose={() => setIsSearchFocused(false)}
                      onNavigate={() => {
                        setSearchQuery("")
                        setIsSearchFocused(false)
                      }}
                    />
                  </div>
                </div>

                {/* Header Actions - Pixel Perfect */}
                <div className="flex items-center space-x-3">
                  {/* Notifications */}
                  <Button variant="ghost" size="sm" className="relative" onClick={() => setIsNotificationModalOpen(true)}>
                    <Bell className="h-5 w-5 text-gray-600" />
                    {notificationCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full"></span>
                    )}
                  </Button>

                  {/* User Menu - Pixel Perfect */}
                  <div className="relative">
                    <button
                      onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                      className="flex items-center space-x-3 text-sm bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 p-2 hover:bg-gray-50 transition-colors border border-gray-200"
                    >
                      <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-sm">
                          {user?.firstName?.[0]}
                          {user?.lastName?.[0]}
                        </span>
                      </div>
                      <div className="hidden sm:block text-left">
                        <p className="text-sm font-medium text-gray-900">
                          {user?.firstName} {user?.lastName}
                        </p>
                        <p className="text-xs text-gray-500">{user?.organizationName}</p>
                        {/* <div className="flex items-center space-x-1">
                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium ${
                            user?.organizationRole === 'OWNER' ? 'bg-purple-100 text-purple-800' :
                            user?.organizationRole === 'ADMIN' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {user?.organizationRole}
                          </span>
                        </div> */}
                      </div>
                      <ChevronDown className="h-4 w-4 text-gray-400" />
                    </button>

                    {/* User Dropdown */}
                    {isUserMenuOpen && (
                      <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg border border-gray-200 shadow-lg py-2 z-50">
                        <div className="px-4 py-3 border-b border-gray-100">
                          <p className="text-sm font-medium text-gray-900">
                            {user?.firstName} {user?.lastName}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">{user?.email}</p>
                          <div className="flex items-center justify-between mt-2">
                            <p className="text-xs text-blue-600 font-medium">{user?.organizationName}</p>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              user?.organizationRole === 'OWNER' ? 'bg-purple-100 text-purple-800' :
                              user?.organizationRole === 'ADMIN' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {user?.organizationRole}
                            </span>
                          </div>
                        {Array.isArray(user?.organizations) && user.organizations.length > 1 && (
                          <div className="mt-3">
                            <label className="block text-[11px] font-medium text-gray-500 mb-1">Switch organization</label>
                            <Select
                              value={user.organizationId}
                              onValueChange={handleOrganizationChange}
                              disabled={isSwitchingOrg}
                            >
                              <SelectTrigger className="h-8 w-full text-xs">
                                <SelectValue placeholder="Select organization" />
                              </SelectTrigger>
                              <SelectContent className="z-[70]">
                                {user.organizations.map((org) => (
                                  <SelectItem key={org.id} value={org.id} className="text-xs">
                                    {org.name} ({org.role})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                        </div>
                        <Link
                          href="/profile"
                          className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 font-medium"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <User className="h-4 w-4 mr-3 text-gray-400" />
                          Profile Settings
                        </Link>
                        {(user?.organizationRole === 'OWNER' || user?.organizationRole === 'ADMIN') && (
                          <Link
                            href="/organization"
                            className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 font-medium"
                            onClick={() => setIsUserMenuOpen(false)}
                          >
                            <Users className="h-4 w-4 mr-3 text-gray-400" />
                            Organization Settings
                          </Link>
                        )}
                        <button
                          onClick={handleLogout}
                          className="flex items-center w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 font-medium"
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
          <main className="flex-1 px-4 py-6 lg:px-8 overflow-y-auto bg-gray-50">
            <div className="w-full space-y-8">
              {children}
            </div>
          </main>
        </div>

        {/* Mobile Sidebar Overlay */}
        {isMobileSidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <div 
              className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-300" 
              onClick={() => setIsMobileSidebarOpen(false)} 
            />
            
            {/* Sidebar */}
            <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white shadow-2xl animate-in slide-in-from-left duration-300 ease-out">
              {/* Close button */}
              <div className="absolute top-0 right-0 -mr-12 pt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="ml-1 flex items-center justify-center h-10 w-10 rounded-full text-white hover:bg-white/20"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              {/* Mobile Sidebar Content */}
              <div className="flex-1 overflow-y-auto">
                {/* Logo Section */}
                <div className="flex items-center flex-shrink-0 px-6 py-8">
                  <div className="relative">
                    <div className="bg-blue-600 p-3 rounded-lg shadow-sm">
                      <Truck className="h-6 w-6 text-white" />
                    </div>
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white shadow-sm"></div>
                  </div>
                  <div className="ml-4">
                    <h1 className="text-xl font-bold text-gray-900">Central Fleet</h1>
                    <p className="text-sm text-gray-500">Customer Portal</p>
                  </div>
                </div>

                {/* Mobile Navigation */}
                <nav className="flex-1 px-4 space-y-2">
                  {navigation.map((item) => {
                    const Icon = item.icon
                    const isActive = currentPage === item.id
                    return (
                      <div key={item.name} className="relative group">
                        <Link
                          href={item.href}
                          onClick={() => setIsMobileSidebarOpen(false)}
                          className={`group flex items-center px-4 py-4 text-base font-medium rounded-lg transition-all duration-200 relative active:bg-gray-100 ${
                            isActive
                              ? "bg-blue-50 text-blue-700 shadow-sm"
                              : "text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm"
                          }`}
                        >
                          <div className="relative">
                            <Icon
                              className={`flex-shrink-0 h-5 w-5 transition-colors duration-200 ${
                                isActive ? "text-blue-600" : "text-gray-400 group-hover:text-gray-600"
                              }`}
                            />
                          </div>
                          <div className="ml-4 flex-1 flex items-center justify-between">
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
                      </div>
                    )
                  })}
                </nav>

                {/* Mobile Bottom Section */}
                <div className="flex-shrink-0 p-4 space-y-2">
                  <div className="relative group">
                    <Link
                      href="/profile"
                      onClick={() => setIsMobileSidebarOpen(false)}
                      className="group flex items-center px-4 py-4 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm rounded-lg transition-all duration-200 active:bg-gray-100"
                    >
                      <Settings className="flex-shrink-0 h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors duration-200" />
                      <span className="ml-4">Settings</span>
                    </Link>
                  </div>

                  <div className="relative group">
                    <Link
                      href="/help"
                      onClick={() => setIsMobileSidebarOpen(false)}
                      className="group flex items-center px-4 py-4 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 hover:shadow-sm rounded-lg transition-all duration-200 active:bg-gray-100"
                    >
                      <HelpCircle className="flex-shrink-0 h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors duration-200" />
                      <span className="ml-4">Help & Support</span>
                    </Link>
                  </div>

                  {/* Mobile Contact Info */}
                  <div className="bg-gray-50 rounded-lg p-4 mt-3">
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

                  {/* Mobile User Info */}
                  <div className="bg-blue-50 rounded-lg p-4 mt-3">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
                        <span className="text-white font-bold text-sm">
                          {user?.firstName?.[0]}
                          {user?.lastName?.[0]}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {user?.firstName} {user?.lastName}
                        </p>
                        <p className="text-xs text-gray-500">{user?.organizationName}</p>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium mt-1 ${
                          user?.organizationRole === 'OWNER' ? 'bg-purple-100 text-purple-800' :
                          user?.organizationRole === 'ADMIN' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {user?.organizationRole}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        setIsMobileSidebarOpen(false)
                        await handleLogout()
                      }}
                      className="flex items-center w-full text-left px-3 py-2 mt-3 text-sm text-red-600 hover:bg-red-50 rounded-lg font-medium transition-colors duration-200"
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Notification Modal */}
        <NotificationsModal 
          isOpen={isNotificationModalOpen} 
          onClose={() => setIsNotificationModalOpen(false)} 
        />

        {/* Global Chatbot */}
        {/* <Chatbot
          isOpen={isChatbotOpen}
          onToggle={() => setIsChatbotOpen(!isChatbotOpen)}
        /> */}
      </div>
    </ProtectedRoute>
  )
}
