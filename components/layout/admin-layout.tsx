"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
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
  Mail,
  Bell,
  HelpCircle,
  DollarSign,
  MessageSquare,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { ImprovedAdminProtectedRoute } from "@/components/ui/improved-admin-errors"
import { Toaster } from "@/components/ui/toaster"
import { NotificationProvider } from "@/components/ui/simple-notification"
import { SidebarCountsProvider, useSidebarCounts } from "@/contexts/sidebar-counts-context"
import AdminSearchResults from "@/components/ui/admin-search-results"
import { InvoiceViewPopup } from "@/components/invoice-view-popup"

interface AdminLayoutProps {
  children: React.ReactNode
  currentPage?: string
}

function AdminLayoutInner({ children, currentPage = "dashboard" }: AdminLayoutProps) {
  const { user, logout } = useAuth()
  const pathname = usePathname()
  const { counts, loading } = useSidebarCounts()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isSearchLoading, setIsSearchLoading] = useState(false)
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [selectedFilters, setSelectedFilters] = useState({
    orders: true,
    quotes: true,
    invoices: true,
    customers: true,
    carriers: true,
  })
  const [showInvoicePopup, setShowInvoicePopup] = useState(false)
  const [invoiceIdForPopup, setInvoiceIdForPopup] = useState<string | null>(null)
  const [invoicePopupIsDraft, setInvoicePopupIsDraft] = useState(false)

  // Add RingCentral scripts for admin pages
  useEffect(() => {
    const addRingCentralScripts = () => {
      // Check if scripts are already added to avoid duplicates
      if (document.querySelector('script[src*="ringcentral-c2d"]') || 
          document.querySelector('script[src*="ringcentral-embeddable"]')) {
        return
      }

      // Use the exact code provided with null checks
      (function() {
        var rcs1 = document.createElement("script");
        rcs1.src = "https://unpkg.com/ringcentral-c2d@1.0.0/build/index.js";
        var rcs = document.createElement("script");
        rcs.src = "https://apps.ringcentral.com/integration/ringcentral-embeddable/latest/adapter.js";
        var rcs0 = document.getElementsByTagName("script")[0];
        if (rcs0 && rcs0.parentNode) {
          rcs0.parentNode.insertBefore(rcs1, rcs0);
          rcs0.parentNode.insertBefore(rcs, rcs0);
        }
      })();
    }

    // Add scripts after component mounts
    addRingCentralScripts()
  }, [])

  // Admin navigation structure with dynamic counts
  const navigation = [
    {
      name: "Dashboard",
      href: "/admin",
      icon: LayoutDashboard,
      id: "dashboard",
    },
    {
      name: "Orders",
      href: "/admin/orders",
      icon: Package,
      id: "orders",
      count: loading ? 0 : counts.orders,
      showCount: true,
    },
    {
      name: "Quotes",
      href: "/admin/quotes",
      icon: FileText,
      id: "quotes",
      count: loading ? 0 : counts.quotes,
      showCount: true,
    },
    {
      name: "Carriers",
      href: "/admin/carriers",
      icon: Truck,
      id: "carriers",
      count: loading ? 0 : counts.carriers,
      showCount: true,
    },
    {
      name: "Rates",
      href: "/admin/rates",
      icon: DollarSign,
      id: "rates",
      count: loading ? 0 : counts.rates,
      showCount: true,
    },
    {
      name: "Customers",
      href: "/admin/customers",
      icon: Users,
      id: "customers",
      count: loading ? 0 : counts.customers,
      showCount: true,
    },
    {
      name: "Finance",
      href: "/admin/invoices",
      icon: CreditCard,
      id: "invoices",
      count: loading ? 0 : counts.invoices,
      showCount: true,
    },
    {
      name: "Email Logs",
      href: "/admin/email-logs",
      icon: Mail,
      id: "email-logs",
      count: 0,
      showCount: false,
    },
    {
      name: "Templates",
      href: "/admin/notification-templates",
      icon: MessageSquare,
      id: "notification-templates",
      count: 0,
      showCount: false,
    }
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
      if (!target.closest('[data-search-dropdown]')) {
        setIsSearchOpen(false)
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

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    console.log('Starting search with:', {
      query: searchQuery,
      filters: selectedFilters
    })

    setIsSearchLoading(true)
    setSearchResults([]) // Clear previous results
    
    try {
      const params = new URLSearchParams({
        q: searchQuery,
        orders: selectedFilters.orders.toString(),
        quotes: selectedFilters.quotes.toString(),
        invoices: selectedFilters.invoices.toString(),
        customers: selectedFilters.customers.toString(),
        carriers: selectedFilters.carriers.toString(),
      })

      console.log('Making API call to:', `/api/admin/search?${params.toString()}`)
      
      const response = await fetch(`/api/admin/search?${params.toString()}`)
      const data = await response.json()
      
      console.log('Search API response:', data)
      
      if (data.success) {
        setSearchResults(data.results || [])
        console.log('Search results set:', data.results?.length || 0, 'results')
      } else {
        console.log('Search failed:', data.error)
        setSearchResults([])
      }
    } catch (error) {
      console.error('Search error:', error)
      setSearchResults([])
    } finally {
      setIsSearchLoading(false)
    }
  }

  const handleResultClick = (result: string | { href: string; type?: string; id?: string; status?: string }) => {
    const href = typeof result === "string" ? result : result.href
    const type = typeof result === "string" ? undefined : result.type
    const id = typeof result === "string" ? undefined : result.id
    const status = typeof result === "string" ? undefined : result.status
    if (type === "invoice" && id) {
      setInvoiceIdForPopup(id)
      setInvoicePopupIsDraft(status === "draft")
      setShowInvoicePopup(true)
      setIsSearchOpen(false)
      setSearchQuery("")
      return
    }
    window.location.href = href
    setIsSearchOpen(false)
    setSearchQuery("")
  }

  // Auto-search when query changes (debounced)
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults([])
      return
    }

    const searchTimeout = setTimeout(() => {
      handleSearch({ preventDefault: () => {} } as React.FormEvent)
    }, 500) // 500ms debounce

    return () => clearTimeout(searchTimeout)
  }, [searchQuery, selectedFilters])

  return (
    <NotificationProvider>
      <ImprovedAdminProtectedRoute>
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50 flex">

        {/* Desktop Sidebar */}
        <div
          className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-30 transition-all duration-300 ease-out max-h-screen overflow-hidden ${
            isSidebarOpen ? "lg:w-72" : "lg:w-20"
          }`}
        >
          <div className="flex flex-col h-full bg-white/95 backdrop-blur-xl border-r border-gray-200/60 shadow-2xl shadow-slate-200/50">
            {/* Logo Section */}
            <div
              className={`flex items-center flex-shrink-0 px-6 py-8 transition-all duration-300 ${!isSidebarOpen ? "px-4" : ""}`}
            >
              <div className="relative">
                <div
                  className={`bg-gradient-to-br from-blue-600 to-blue-700 p-3 rounded-xl shadow-lg shadow-blue-600/25 transition-all duration-300 ${!isSidebarOpen ? "p-2" : ""}`}
                >
                  <Truck
                    className={`text-white transition-all duration-300 ${!isSidebarOpen ? "h-5 w-5" : "h-6 w-6"}`}
                  />
                </div>
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-br from-emerald-400 to-green-500 rounded-full border-2 border-white shadow-lg animate-pulse"></div>
              </div>
              {isSidebarOpen && (
                <div className="ml-4 transition-all duration-300">
                  <h1 className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">Central Fleet</h1>
                  <p className="text-sm text-gray-500 font-medium">Admin Portal</p>
                </div>
              )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-4 py-2 space-y-2">
              {navigation.map((item) => {
                const Icon = item.icon
                const isActive = currentPage === item.id
                return (
                  <div key={item.name} className="relative group">
                    <Link
                      href={item.href}
                      className={`group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-300 relative ${
                        isActive
                          ? "bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 shadow-lg shadow-blue-100/50 border border-blue-100/50"
                          : "text-gray-600 hover:text-gray-900 hover:bg-gradient-to-r hover:from-gray-50 hover:to-slate-50 hover:shadow-md hover:shadow-gray-100/50"
                      } ${!isSidebarOpen ? "justify-center" : ""}`}
                    >
                      <div className="relative">
                        <Icon
                          className={`flex-shrink-0 h-5 w-5 transition-all duration-300 ${
                            isActive ? "text-blue-600 scale-110" : "text-gray-400 group-hover:text-gray-600 group-hover:scale-105"
                          }`}
                        />
                        {!isSidebarOpen && item.showCount && item.count > 0 && (
                          <span className="absolute -top-2 -right-2 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white bg-gradient-to-r from-red-500 to-red-600 rounded-full min-w-[18px] h-[18px] shadow-lg shadow-red-500/30 animate-pulse">
                            {loading ? '...' : item.count}
                          </span>
                        )}
                      </div>
                      {isSidebarOpen && (
                        <div className="ml-4 flex-1 flex items-center justify-between min-w-0">
                          <span className="truncate">{item.name}</span>
                          {item.showCount && (
                            <span
                              className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-bold transition-all duration-300 shadow-sm flex-shrink-0 ${
                                isActive ? "bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 shadow-blue-200/50" : "bg-gradient-to-r from-gray-100 to-slate-100 text-gray-600 shadow-gray-200/50"
                              }`}
                            >
                              {loading ? '...' : (item.count || 0)}
                            </span>
                          )}
                        </div>
                      )}
                    </Link>

                    {/* Tooltip for collapsed state */}
                    {!isSidebarOpen && (
                      <div className="absolute left-full ml-4 px-3 py-2 bg-gray-900/95 backdrop-blur-sm text-white text-sm rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-50 shadow-2xl shadow-gray-900/50">
                        <div className="font-medium">{item.name}</div>
                        {item.showCount && <div className="text-xs text-gray-300 mt-0.5">{loading ? '...' : (item.count || 0)} items</div>}
                        <div className="absolute top-1/2 -left-1 transform -translate-y-1/2 w-2 h-2 bg-gray-900/95 rotate-45"></div>
                      </div>
                    )}
                  </div>
                )
              })}
            </nav>

            {/* Bottom Section */}
            <div className="flex-shrink-0 p-4 space-y-2 mt-auto">
              <div className="relative group">
                <Link
                  href="/admin/settings"
                  className={`group flex items-center px-4 py-3 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gradient-to-r hover:from-gray-50 hover:to-slate-50 hover:shadow-md hover:shadow-gray-100/50 rounded-xl transition-all duration-300 ${!isSidebarOpen ? "justify-center" : ""}`}
                >
                  <Settings className="flex-shrink-0 h-5 w-5 text-gray-400 group-hover:text-gray-600 group-hover:scale-105 transition-all duration-300" />
                  {isSidebarOpen && <span className="ml-4">Settings</span>}
                </Link>
                {!isSidebarOpen && (
                  <div className="absolute left-full ml-4 px-3 py-2 bg-gray-900/95 backdrop-blur-sm text-white text-sm rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-50 shadow-2xl shadow-gray-900/50">
                    Settings
                    <div className="absolute top-1/2 -left-1 transform -translate-y-1/2 w-2 h-2 bg-gray-900/95 rotate-45"></div>
                  </div>
                )}
              </div>

              <div className="relative group">
                <Link
                  href="/admin/help"
                  className={`group flex items-center px-4 py-3 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gradient-to-r hover:from-gray-50 hover:to-slate-50 hover:shadow-md hover:shadow-gray-100/50 rounded-xl transition-all duration-300 ${!isSidebarOpen ? "justify-center" : ""}`}
                >
                  <HelpCircle className="flex-shrink-0 h-5 w-5 text-gray-400 group-hover:text-gray-600 group-hover:scale-105 transition-all duration-300" />
                  {isSidebarOpen && <span className="ml-4">Help & Support</span>}
                </Link>
                {!isSidebarOpen && (
                  <div className="absolute left-full ml-4 px-3 py-2 bg-gray-900/95 backdrop-blur-sm text-white text-sm rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-50 shadow-2xl shadow-gray-900/50">
                    Help & Support
                    <div className="absolute top-1/2 -left-1 transform -translate-y-1/2 w-2 h-2 bg-gray-900/95 rotate-45"></div>
                  </div>
                )}
              </div>

              {/* Collapse Button */}
              <div className="pt-3 border-t border-gray-200">
                <button
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  className="w-full flex items-center justify-center px-3 py-2 text-xs font-medium text-gray-400 hover:text-gray-600 rounded-lg transition-colors duration-200"
                >
                  <div className="flex items-center space-x-1">
                    <div className="w-1 h-1 bg-current rounded-full"></div>
                    <div className="w-1 h-1 bg-current rounded-full"></div>
                    <div className="w-1 h-1 bg-current rounded-full"></div>
                  </div>
                </button>
              </div>

              {/* Contact Info */}
              {isSidebarOpen && (
                <div className="bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl p-4 mt-3 transition-all duration-300 border border-green-100/50 shadow-sm shadow-green-100/50">
                  <div className="flex items-center">
                    <div className="bg-gradient-to-br from-green-100 to-emerald-100 p-2 rounded-xl mr-3 shadow-sm">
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
            <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white/95 backdrop-blur-xl shadow-2xl shadow-slate-200/50">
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

              {/* Mobile content */}
              <div className="flex-1 overflow-y-auto">
                {/* Mobile Logo */}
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

                {/* Mobile Navigation */}
                <nav className="px-4 py-6 space-y-2">
                  {navigation.map((item) => {
                    const Icon = item.icon
                    const isActive = currentPage === item.id
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        className={`group flex items-center px-4 py-3 text-base font-medium rounded-xl transition-all duration-300 ${
                          isActive
                            ? "bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 shadow-lg shadow-blue-100/50 border border-blue-100/50"
                            : "text-gray-600 hover:text-gray-900 hover:bg-gradient-to-r hover:from-gray-50 hover:to-slate-50 hover:shadow-md hover:shadow-gray-100/50"
                        }`}
                        onClick={() => setIsMobileSidebarOpen(false)}
                      >
                        <Icon
                          className={`mr-4 flex-shrink-0 h-5 w-5 transition-all duration-300 ${
                            isActive ? "text-blue-600 scale-110" : "text-gray-400 group-hover:text-gray-600 group-hover:scale-105"
                          }`}
                        />
                        <div className="flex-1 flex items-center justify-between">
                          <span>{item.name}</span>
                          {item.showCount && (
                            <span
                              className={`inline-flex items-center justify-center px-2.5 py-1 rounded-full text-xs font-bold transition-all duration-300 shadow-sm ${
                                isActive ? "bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 shadow-blue-200/50" : "bg-gradient-to-r from-gray-100 to-slate-100 text-gray-600 shadow-gray-200/50"
                              }`}
                            >
                              {loading ? '...' : (item.count || 0)}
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
          className={`flex-1 flex flex-col transition-all duration-300 ease-out overflow-x-hidden ${isSidebarOpen ? "lg:ml-72" : "lg:ml-20"}`}
        >
          {/* Top Header */}
          <header className="bg-white/95 backdrop-blur-xl border-b border-gray-200/60 shadow-lg shadow-slate-200/50">
            <div className="px-6 py-4 lg:px-8">
              <div className="flex justify-between items-center">
                {/* Mobile menu button */}
                <div className="flex items-center lg:hidden">
                  <Button variant="ghost" size="sm" onClick={() => setIsMobileSidebarOpen(true)}>
                    <Menu className="h-5 w-5" />
                  </Button>
                </div>

                {/* Center - Search */}
                <div className="flex-1 max-w-2xl pr-2 md:pr-4 z-10" data-search-dropdown>
                  <form onSubmit={handleSearch} className="relative">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search orders, quotes, invoices, customers, carriers..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onClick={() => setIsSearchOpen(true)}
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        suppressHydrationWarning={true}
                      />
                      {isSearchLoading && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        </div>
                      )}
                      {!isSearchLoading && searchQuery && (
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <button 
                            onClick={() => {
                              setSearchQuery("")
                              setSearchResults([])
                              setIsSearchOpen(false)
                            }} 
                            className="text-gray-400 hover:text-gray-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                    {isSearchOpen && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
                        <div className="p-2 border-b border-gray-100">
                          <div className="flex items-center gap-2 overflow-x-auto pb-2">
                            <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 cursor-pointer">
                              <Checkbox
                                checked={selectedFilters.orders}
                                onCheckedChange={(checked) =>
                                  setSelectedFilters((prev) => ({
                                    ...prev,
                                    orders: checked as boolean,
                                  }))
                                }
                              />
                              Orders
                            </label>
                            <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 cursor-pointer">
                              <Checkbox
                                checked={selectedFilters.quotes}
                                onCheckedChange={(checked) =>
                                  setSelectedFilters((prev) => ({
                                    ...prev,
                                    quotes: checked as boolean,
                                  }))
                                }
                              />
                              Quotes
                            </label>
                            <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 cursor-pointer">
                              <Checkbox
                                checked={selectedFilters.invoices}
                                onCheckedChange={(checked) =>
                                  setSelectedFilters((prev) => ({
                                    ...prev,
                                    invoices: checked as boolean,
                                  }))
                                }
                              />
                              Invoices
                            </label>
                            <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 cursor-pointer">
                              <Checkbox
                                checked={selectedFilters.customers}
                                onCheckedChange={(checked) =>
                                  setSelectedFilters((prev) => ({
                                    ...prev,
                                    customers: checked as boolean,
                                  }))
                                }
                              />
                              Customers
                            </label>
                            <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 cursor-pointer">
                              <Checkbox
                                checked={selectedFilters.carriers}
                                onCheckedChange={(checked) =>
                                  setSelectedFilters((prev) => ({
                                    ...prev,
                                    carriers: checked as boolean,
                                  }))
                                }
                              />
                              Carriers
                            </label>
                          </div>
                        </div>
                        {isSearchLoading ? (
                          <div className="p-6 text-center">
                            <div className="flex items-center justify-center space-x-2">
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                              <span className="text-gray-500">Searching...</span>
                            </div>
                            <div className="text-xs text-gray-400 mt-2">
                              Searching in {Object.values(selectedFilters).filter(Boolean).length} module(s)
                            </div>
                          </div>
                        ) : searchResults.length > 0 ? (
                          searchResults.map((result) => (
                            <div key={`${result.type}-${result.id}`}>
                              {/* Main result button */}
                              <button
                                onClick={() => handleResultClick({ href: result.href, type: result.type, id: result.id, status: result.status })}
                                className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3 border-b border-gray-100"
                              >
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-gray-900 truncate">
                                    {result.title}
                                  </div>
                                  <div className="text-sm text-gray-500 truncate">
                                    {result.subtitle}
                                  </div>
                                </div>
                                <div className="flex-shrink-0">
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    {result.type}
                                  </span>
                                </div>
                              </button>

                              {/* Related Customer Information - Separate Clickable Card */}
                              {result.relatedData?.customer && (
                                <button
                                  onClick={() => handleResultClick(`/admin/customers/${result.relatedData?.customer?.id}`)}
                                  className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3 border-b border-gray-100"
                                >
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-900 truncate">
                                      {result.relatedData.customer.name}
                                    </div>
                                    <div className="text-sm text-gray-500 truncate">
                                      {result.relatedData.customer.company || result.relatedData.customer.email}
                                    </div>
                                  </div>
                                  <div className="flex-shrink-0">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                                      customer
                                    </span>
                                  </div>
                                </button>
                              )}

                              {/* Related Carrier Information - Separate Clickable Card */}
                              {result.relatedData?.carrier && (
                                <button
                                  onClick={() => handleResultClick(`/admin/carriers/${result.relatedData?.carrier?.id}`)}
                                  className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3 border-b border-gray-100"
                                >
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-900 truncate">
                                      {result.relatedData.carrier.name}
                                    </div>
                                    <div className="text-sm text-gray-500 truncate">
                                      {result.relatedData.carrier.email || result.relatedData.carrier.phone || `DOT: ${result.relatedData.carrier.dot_number}`}
                                    </div>
                                  </div>
                                  <div className="flex-shrink-0">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                                      carrier
                                    </span>
                                  </div>
                                </button>
                              )}

                              {/* Related Quote Information - Separate Clickable Card */}
                              {result.relatedData?.quote && (
                                <button
                                  onClick={() => handleResultClick(`/admin/quotes/${result.relatedData?.quote?.id}`)}
                                  className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3 border-b border-gray-100"
                                >
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-900 truncate">
                                      Quote #{result.relatedData.quote.quote_id}
                                    </div>
                                    <div className="text-sm text-gray-500 truncate">
                                      {result.relatedData.quote.pickup_city && result.relatedData.quote.delivery_city 
                                        ? `${result.relatedData.quote.pickup_city} → ${result.relatedData.quote.delivery_city}`
                                        : result.relatedData.quote.pickup_city || result.relatedData.quote.delivery_city || 'Quote Request'
                                      }
                                      {result.relatedData.quote.total_price && ` • $${result.relatedData.quote.total_price.toFixed(2)}`}
                                    </div>
                                  </div>
                                  <div className="flex-shrink-0">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                      quote
                                    </span>
                                  </div>
                                </button>
                              )}

                              {/* Related Orders Information - Display All Orders */}
                              {result.relatedData?.orders && result.relatedData.orders.map((order: any, index: number) => (
                                <button
                                  key={`order-${order.id}-${index}`}
                                  onClick={() => handleResultClick(`/admin/orders/${order.id}`)}
                                  className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-3 border-b border-gray-100"
                                >
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-900 truncate">
                                      Order #{order.order_id}
                                    </div>
                                    <div className="text-sm text-gray-500 truncate">
                                      {order.status} • {order.created_at ? new Date(order.created_at).toLocaleDateString() : ''}
                                    </div>
                                  </div>
                                  <div className="flex-shrink-0">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                      order
                                    </span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          ))
                        ) : (
                          searchQuery.trim() !== "" &&
                          !isSearchLoading && (
                            <div className="p-6 text-center">
                              <div className="text-gray-500 mb-2">
                                No results for '{searchQuery}'
                              </div>
                              <div className="text-sm text-gray-400">
                                Try different keywords or check spelling
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </form>
                </div>

                {/* Header Actions */}
                <div className="flex items-center space-x-3">
                  {/* Notifications */}
                  <Button variant="ghost" size="sm" className="relative hover:bg-gradient-to-r hover:from-gray-50 hover:to-slate-50 hover:shadow-md hover:shadow-gray-100/50 rounded-xl transition-all duration-300">
                    <Bell className="h-5 w-5 text-gray-600 transition-all duration-300 hover:scale-105" />
                    <span className="absolute -top-1 -right-1 h-3 w-3 bg-gradient-to-r from-red-500 to-red-600 rounded-full shadow-lg shadow-red-500/30 animate-pulse"></span>
                  </Button>

                  {/* User Menu */}
                  <div className="relative" data-user-menu>
                    <button
                      onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                      className="flex items-center space-x-3 text-sm bg-white/90 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 p-2 hover:bg-gradient-to-r hover:from-gray-50 hover:to-slate-50 hover:shadow-md hover:shadow-gray-100/50 transition-all duration-300 border border-gray-200/60"
                    >
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-md shadow-blue-600/25">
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
                      <div className="absolute right-0 mt-2 w-64 bg-white/95 backdrop-blur-xl rounded-xl border border-gray-200/60 shadow-2xl shadow-slate-200/50 py-2 z-50">
                        <div className="px-4 py-3 border-b border-gray-100">
                          <p className="text-sm font-medium text-gray-900">
                            {user?.firstName || 'Admin'} {user?.lastName || 'User'}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">{user?.email || 'admin@centralfleet.com'}</p>
                          <p className="text-xs text-blue-600 font-medium">Operations Manager</p>
                        </div>
                        <Link
                          href="/admin/profile"
                          className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-slate-50 font-medium transition-all duration-300 rounded-lg mx-1"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <User className="h-4 w-4 mr-3 text-gray-400" />
                          Profile Settings
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="flex items-center w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-gradient-to-r hover:from-red-50 hover:to-red-50 font-medium transition-all duration-300 rounded-lg mx-1"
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
          <main className="flex-1 px-6 py-8 lg:px-8 overflow-y-auto bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/50">
            <div className="w-full space-y-8">{children}</div>
          </main>
        </div>
        </div>
        <InvoiceViewPopup
          isOpen={showInvoicePopup}
          onClose={() => {
            setShowInvoicePopup(false)
            setInvoiceIdForPopup(null)
            setInvoicePopupIsDraft(false)
          }}
          invoiceId={invoiceIdForPopup}
          isDraft={invoicePopupIsDraft}
        />
        <Toaster />
      </ImprovedAdminProtectedRoute>
    </NotificationProvider>
  )
}

export default function AdminLayout(props: AdminLayoutProps) {
  return (
    <SidebarCountsProvider>
      <AdminLayoutInner {...props} />
    </SidebarCountsProvider>
  )
}