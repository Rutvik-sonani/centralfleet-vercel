"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { X, Loader2, Calendar, User, Truck, DollarSign } from "lucide-react"
import { toast } from "sonner"

interface AdvancedFiltersOrdersProps {
  isOpen: boolean
  onClose: () => void
  onApplyFilters: (filters: OrderFilterState) => void
  onClearFilters: () => void
  carriers: string[]
  customers: string[]
  routes: string[]
  loading?: boolean
}

interface OrderFilterState {
  carriers: string[]
  customers: string[]
  routes: {
    from: string
    to: string
  }
  dateRange: {
    preset: string
    from: string
    to: string
  }
  priceRange: {
    min: string
    max: string
  }
  marginRange: {
    min: string
    max: string
  }
}


const DATE_RANGE_PRESETS = [
  { value: "all", label: "All Time" },
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last7days", label: "Last 7 Days" },
  { value: "last30days", label: "Last 30 Days" },
  { value: "thisMonth", label: "This Month" },
  { value: "lastMonth", label: "Last Month" },
  { value: "custom", label: "Custom range" }
]

export default function AdvancedFiltersOrders({
  isOpen,
  onClose,
  onApplyFilters,
  onClearFilters,
  carriers,
  customers,
  routes,
  loading = false
}: AdvancedFiltersOrdersProps) {
  const [filters, setFilters] = useState<OrderFilterState>({
    carriers: [],
    customers: [],
    routes: { from: "", to: "" },
    dateRange: { preset: "all", from: "", to: "" },
    priceRange: { min: "", max: "" },
    marginRange: { min: "", max: "" }
  })

  const [carrierSearch, setCarrierSearch] = useState("")
  const [customerSearch, setCustomerSearch] = useState("")
  const [fromSuggestions, setFromSuggestions] = useState<string[]>([])
  const [toSuggestions, setToSuggestions] = useState<string[]>([])
  const [showFromSuggestions, setShowFromSuggestions] = useState(false)
  const [showToSuggestions, setShowToSuggestions] = useState(false)
  const [isSearchingFrom, setIsSearchingFrom] = useState(false)
  const [isSearchingTo, setIsSearchingTo] = useState(false)
  const [fromSearchTimeout, setFromSearchTimeout] = useState<NodeJS.Timeout | null>(null)
  const [toSearchTimeout, setToSearchTimeout] = useState<NodeJS.Timeout | null>(null)
  const [isApplying, setIsApplying] = useState(false)
  const [isClearing, setIsClearing] = useState(false)

  const filteredCarriers = carriers.filter(carrier =>
    carrier.toLowerCase().includes(carrierSearch.toLowerCase())
  )

  const filteredCustomers = customers.filter(customer =>
    customer.toLowerCase().includes(customerSearch.toLowerCase())
  )

  // Handle preset date selection
  const handleDateRangePreset = (preset: string) => {
    const today = new Date()
    let fromDate = ""
    let toDate = ""

    switch (preset) {
      case "today":
        fromDate = today.toISOString().split('T')[0]
        toDate = today.toISOString().split('T')[0]
        break
      case "yesterday":
        const yesterday = new Date(today)
        yesterday.setDate(today.getDate() - 1)
        fromDate = yesterday.toISOString().split('T')[0]
        toDate = yesterday.toISOString().split('T')[0]
        break
      case "last7days":
        const lastWeek = new Date(today)
        lastWeek.setDate(today.getDate() - 7)
        fromDate = lastWeek.toISOString().split('T')[0]
        toDate = today.toISOString().split('T')[0]
        break
      case "last30days":
        const lastMonth = new Date(today)
        lastMonth.setDate(today.getDate() - 30)
        fromDate = lastMonth.toISOString().split('T')[0]
        toDate = today.toISOString().split('T')[0]
        break
      case "thisMonth":
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1)
        fromDate = firstDay.toISOString().split('T')[0]
        toDate = today.toISOString().split('T')[0]
        break
      case "lastMonth":
        const firstDayLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
        const lastDayLastMonth = new Date(today.getFullYear(), today.getMonth(), 0)
        fromDate = firstDayLastMonth.toISOString().split('T')[0]
        toDate = lastDayLastMonth.toISOString().split('T')[0]
        break
      case "custom":
        // Keep existing dates for custom
        break
      default:
        fromDate = ""
        toDate = ""
    }

    setFilters(prev => ({
      ...prev,
      dateRange: {
        preset,
        from: fromDate,
        to: toDate
      }
    }))
  }


  const handleCarrierToggle = (carrier: string) => {
    setFilters(prev => ({
      ...prev,
      carriers: prev.carriers.includes(carrier)
        ? prev.carriers.filter(c => c !== carrier)
        : [...prev.carriers, carrier]
    }))
  }

  const handleCustomerToggle = (customer: string) => {
    setFilters(prev => ({
      ...prev,
      customers: prev.customers.includes(customer)
        ? prev.customers.filter(c => c !== customer)
        : [...prev.customers, customer]
    }))
  }


  const handleSelectAllCarriers = () => {
    setFilters(prev => ({
      ...prev,
      carriers: filteredCarriers
    }))
  }

  const handleClearCarriers = () => {
    setFilters(prev => ({
      ...prev,
      carriers: []
    }))
  }

  const handleSelectAllCustomers = () => {
    setFilters(prev => ({
      ...prev,
      customers: filteredCustomers
    }))
  }

  const handleClearCustomers = () => {
    setFilters(prev => ({
      ...prev,
      customers: []
    }))
  }

  // Handle from location search with suggestions
  const handleFromSearch = (searchTerm: string) => {
    setFilters(prev => ({
      ...prev,
      routes: { ...prev.routes, from: searchTerm }
    }))
    
    // Clear existing timeout
    if (fromSearchTimeout) {
      clearTimeout(fromSearchTimeout)
    }
    
    if (searchTerm.length > 1) {
      setIsSearchingFrom(true)
      setShowFromSuggestions(true)
      
      const timeout = setTimeout(async () => {
        try {
          const response = await fetch(`/api/admin/locations?search=${encodeURIComponent(searchTerm)}&limit=10`)
          const data = await response.json()
          
          if (data.success) {
            setFromSuggestions(data.locations)
          } else {
            // Fallback to local filtering
            const suggestions = routes.map(route => route.split(' → ')[0])
              .filter((location, index, self) => self.indexOf(location) === index)
              .filter(location => location.toLowerCase().includes(searchTerm.toLowerCase()))
            setFromSuggestions(suggestions)
          }
        } catch (error) {
          console.error('Error fetching from suggestions:', error)
          const suggestions = routes.map(route => route.split(' → ')[0])
            .filter((location, index, self) => self.indexOf(location) === index)
            .filter(location => location.toLowerCase().includes(searchTerm.toLowerCase()))
          setFromSuggestions(suggestions)
        } finally {
          setIsSearchingFrom(false)
        }
      }, 300)
      
      setFromSearchTimeout(timeout)
    } else {
      setFromSuggestions([])
      setShowFromSuggestions(false)
      setIsSearchingFrom(false)
    }
  }

  // Handle to location search with suggestions
  const handleToSearch = (searchTerm: string) => {
    setFilters(prev => ({
      ...prev,
      routes: { ...prev.routes, to: searchTerm }
    }))
    
    // Clear existing timeout
    if (toSearchTimeout) {
      clearTimeout(toSearchTimeout)
    }
    
    if (searchTerm.length > 1) {
      setIsSearchingTo(true)
      setShowToSuggestions(true)
      
      const timeout = setTimeout(async () => {
        try {
          const response = await fetch(`/api/admin/locations?search=${encodeURIComponent(searchTerm)}&limit=10`)
          const data = await response.json()
          
          if (data.success) {
            setToSuggestions(data.locations)
          } else {
            // Fallback to local filtering
            const suggestions = routes.map(route => route.split(' → ')[1])
              .filter((location, index, self) => self.indexOf(location) === index)
              .filter(location => location.toLowerCase().includes(searchTerm.toLowerCase()))
            setToSuggestions(suggestions)
          }
        } catch (error) {
          console.error('Error fetching to suggestions:', error)
          const suggestions = routes.map(route => route.split(' → ')[1])
            .filter((location, index, self) => self.indexOf(location) === index)
            .filter(location => location.toLowerCase().includes(searchTerm.toLowerCase()))
          setToSuggestions(suggestions)
        } finally {
          setIsSearchingTo(false)
        }
      }, 300)
      
      setToSearchTimeout(timeout)
    } else {
      setToSuggestions([])
      setShowToSuggestions(false)
      setIsSearchingTo(false)
    }
  }

  const handleClearRoutes = () => {
    setFilters(prev => ({
      ...prev,
      routes: { from: "", to: "" }
    }))
  }

  const handleApplyFilters = async () => {
    setIsApplying(true)
    
    try {
      // Validate price range
      if (filters.priceRange.min && filters.priceRange.max) {
        const min = parseFloat(filters.priceRange.min)
        const max = parseFloat(filters.priceRange.max)
        if (min > max) {
          toast.error("Minimum price cannot be greater than maximum price")
          return
        }
      }

      // Validate margin range
      if (filters.marginRange.min && filters.marginRange.max) {
        const min = parseFloat(filters.marginRange.min)
        const max = parseFloat(filters.marginRange.max)
        if (min > max) {
          toast.error("Minimum margin cannot be greater than maximum margin")
          return
        }
      }

      // Validate date range
      if (filters.dateRange.from && filters.dateRange.to) {
        const fromDate = new Date(filters.dateRange.from)
        const toDate = new Date(filters.dateRange.to)
        if (fromDate > toDate) {
          toast.error("From date cannot be after To date")
          return
        }
      }

      // Check if any filters are applied
      const hasFilters = 
        filters.carriers.length > 0 ||
        filters.customers.length > 0 ||
        filters.routes.from !== "" ||
        filters.routes.to !== "" ||
        filters.dateRange.from !== "" ||
        filters.dateRange.to !== "" ||
        filters.priceRange.min !== "" ||
        filters.priceRange.max !== "" ||
        filters.marginRange.min !== "" ||
        filters.marginRange.max !== ""

      if (!hasFilters) {
        toast.info("Please select at least one filter option")
        return
      }

      // Simulate a small delay to show loading effect
      await new Promise(resolve => setTimeout(resolve, 500))
      
      onApplyFilters(filters)
      toast.success("Filters applied successfully")
    } finally {
      setIsApplying(false)
    }
  }

  const handleClearAllFilters = async () => {
    setIsClearing(true)
    
    try {
      // Simulate a small delay to show loading effect
      await new Promise(resolve => setTimeout(resolve, 300))
      
      setFilters({
        carriers: [],
        customers: [],
        routes: { from: "", to: "" },
        dateRange: { preset: "all", from: "", to: "" },
        priceRange: { min: "", max: "" },
        marginRange: { min: "", max: "" }
      })
      setCarrierSearch("")
      setCustomerSearch("")
      setFromSuggestions([])
      setToSuggestions([])
      setShowFromSuggestions(false)
      setShowToSuggestions(false)
      setIsSearchingFrom(false)
      setIsSearchingTo(false)
      onClearFilters()
      toast.success("All filters cleared")
    } finally {
      setIsClearing(false)
    }
  }

  // Calculate active filter count
  const getActiveFilterCount = () => {
    let count = 0
    if (filters.carriers.length > 0) count++
    if (filters.customers.length > 0) count++
    if (filters.routes.from !== "" || filters.routes.to !== "") count++
    if (filters.dateRange.from !== "" || filters.dateRange.to !== "") count++
    if (filters.priceRange.min !== "" || filters.priceRange.max !== "") count++
    if (filters.marginRange.min !== "" || filters.marginRange.max !== "") count++
    return count
  }

  const activeFilterCount = getActiveFilterCount()

  // Handle escape key to close modal and disable body scroll
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose()
      }
    }

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.closest('.from-suggestions') && !target.closest('input[placeholder*="From"]')) {
        setShowFromSuggestions(false)
      }
      if (!target.closest('.to-suggestions') && !target.closest('input[placeholder*="To"]')) {
        setShowToSuggestions(false)
      }
    }

    if (isOpen) {
      // Disable body scroll when modal is open
      document.body.style.overflow = 'hidden'
      document.addEventListener('keydown', handleEscape)
      document.addEventListener('click', handleClickOutside)
      return () => {
        document.body.style.overflow = 'unset'
        document.removeEventListener('keydown', handleEscape)
        document.removeEventListener('click', handleClickOutside)
      }
    } else {
      // Ensure body scroll is enabled when modal is closed
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (fromSearchTimeout) {
        clearTimeout(fromSearchTimeout)
      }
      if (toSearchTimeout) {
        clearTimeout(toSearchTimeout)
      }
    }
  }, [fromSearchTimeout, toSearchTimeout])

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed top-0 left-0 w-full h-full bg-black/20 z-40" 
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="fixed top-0 right-0 h-full w-[400px] bg-background shadow-2xl transition-transform duration-300 ease-in-out z-50 flex flex-col translate-x-0">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-foreground">Advanced Filters</h2>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                {activeFilterCount} active
              </span>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">

          {/* Carrier Filter */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium text-muted-foreground">Carrier</Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSelectAllCarriers}
                className="text-xs h-7 px-2"
              >
                Show All
              </Button>
            </div>
            <Input
              placeholder="Search carriers..."
              value={carrierSearch}
              onChange={(e) => setCarrierSearch(e.target.value)}
              className="h-9"
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSelectAllCarriers}
                className="flex-1 text-xs h-8"
              >
                Select All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearCarriers}
                className="flex-1 text-xs h-8"
              >
                Clear
              </Button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-border rounded-lg p-3">
              {filteredCarriers.map((carrier) => (
                <div key={carrier} className="flex items-center space-x-2">
                  <Checkbox
                    id={`carrier-${carrier}`}
                    checked={filters.carriers.includes(carrier)}
                    onCheckedChange={() => handleCarrierToggle(carrier)}
                  />
                  <Label
                    htmlFor={`carrier-${carrier}`}
                    className="text-sm cursor-pointer flex-1"
                  >
                    {carrier}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-border"></div>

          {/* Customer Filter */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium text-muted-foreground">Customer</Label>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSelectAllCustomers}
                className="text-xs h-7 px-2"
              >
                Show All
              </Button>
            </div>
            <Input
              placeholder="Search customers..."
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              className="h-9"
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSelectAllCustomers}
                className="flex-1 text-xs h-8"
              >
                Select All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearCustomers}
                className="flex-1 text-xs h-8"
              >
                Clear
              </Button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-border rounded-lg p-3">
              {filteredCustomers.map((customer) => (
                <div key={customer} className="flex items-center space-x-2">
                  <Checkbox
                    id={`customer-${customer}`}
                    checked={filters.customers.includes(customer)}
                    onCheckedChange={() => handleCustomerToggle(customer)}
                  />
                  <Label
                    htmlFor={`customer-${customer}`}
                    className="text-sm cursor-pointer flex-1"
                  >
                    {customer}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-border"></div>

          {/* Route Filter */}
          <div className="space-y-3">
            <Label className="text-sm font-medium text-muted-foreground">Route</Label>
            <div className="space-y-3">
              <div className="relative">
                <Input
                  placeholder="From location..."
                  value={filters.routes.from}
                  onChange={(e) => handleFromSearch(e.target.value)}
                  onFocus={() => setShowFromSuggestions(fromSuggestions.length > 0 || isSearchingFrom)}
                  className="h-9"
                />
                {isSearchingFrom && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                  </div>
                )}
                {/* From Suggestions Dropdown */}
                {showFromSuggestions && (
                  <div className="from-suggestions absolute top-full left-0 right-0 mt-1 bg-white border border-border rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                    {isSearchingFrom ? (
                      <div className="px-3 py-4 flex items-center justify-center text-sm text-gray-500">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Searching locations...
                      </div>
                    ) : fromSuggestions.length > 0 ? (
                      fromSuggestions.map((location, index) => (
                        <div
                          key={index}
                          className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-sm border-b border-gray-100 last:border-b-0"
                          onClick={() => {
                            setFilters(prev => ({
                              ...prev,
                              routes: { ...prev.routes, from: location }
                            }))
                            setShowFromSuggestions(false)
                          }}
                        >
                          {location}
                        </div>
                      ))
                    ) : filters.routes.from.length > 1 ? (
                      <div className="px-3 py-4 text-sm text-gray-500 text-center">
                        No locations found for "{filters.routes.from}"
                      </div>
                    ) : null}
                  </div>
                )}
                <span className="text-xs text-muted-foreground mt-1 block">From</span>
              </div>
              <div className="relative">
                <Input
                  placeholder="To location..."
                  value={filters.routes.to}
                  onChange={(e) => handleToSearch(e.target.value)}
                  onFocus={() => setShowToSuggestions(toSuggestions.length > 0 || isSearchingTo)}
                  className="h-9"
                />
                {isSearchingTo && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                  </div>
                )}
                {/* To Suggestions Dropdown */}
                {showToSuggestions && (
                  <div className="to-suggestions absolute top-full left-0 right-0 mt-1 bg-white border border-border rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                    {isSearchingTo ? (
                      <div className="px-3 py-4 flex items-center justify-center text-sm text-gray-500">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Searching locations...
                      </div>
                    ) : toSuggestions.length > 0 ? (
                      toSuggestions.map((location, index) => (
                        <div
                          key={index}
                          className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-sm border-b border-gray-100 last:border-b-0"
                          onClick={() => {
                            setFilters(prev => ({
                              ...prev,
                              routes: { ...prev.routes, to: location }
                            }))
                            setShowToSuggestions(false)
                          }}
                        >
                          {location}
                        </div>
                      ))
                    ) : filters.routes.to.length > 1 ? (
                      <div className="px-3 py-4 text-sm text-gray-500 text-center">
                        No locations found for "{filters.routes.to}"
                      </div>
                    ) : null}
                  </div>
                )}
                <span className="text-xs text-muted-foreground mt-1 block">To</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearRoutes}
                className="w-full text-xs h-8"
              >
                Clear
              </Button>
            </div>
          </div>

          <div className="border-t border-border"></div>

          {/* Date Range Filter */}
          <div className="space-y-3">
            <Label className="text-sm font-medium text-muted-foreground">Order Date</Label>
            <Select
              value={filters.dateRange.preset}
              onValueChange={handleDateRangePreset}
            >
              <SelectTrigger className="w-fit h-9">
                <SelectValue placeholder="Quick presets..." />
              </SelectTrigger>
              <SelectContent>
                {DATE_RANGE_PRESETS.map((preset) => (
                  <SelectItem key={preset.value} value={preset.value}>
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Input
                  type="date"
                  value={filters.dateRange.from}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    dateRange: { ...prev.dateRange, from: e.target.value }
                  }))}
                  className="h-9"
                />
                <span className="text-xs text-muted-foreground mt-1 block">From</span>
              </div>
              <div>
                <Input
                  type="date"
                  value={filters.dateRange.to}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    dateRange: { ...prev.dateRange, to: e.target.value }
                  }))}
                  className="h-9"
                />
                <span className="text-xs text-muted-foreground mt-1 block">To</span>
              </div>
            </div>
          </div>

          <div className="border-t border-border"></div>

          {/* Price Range Filter */}
          <div className="space-y-3">
            <Label className="text-sm font-medium text-muted-foreground">Price Range ($)</Label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Input
                  placeholder="$0"
                  type="number"
                  value={filters.priceRange.min}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    priceRange: { ...prev.priceRange, min: e.target.value }
                  }))}
                  className="h-9"
                />
                <span className="text-xs text-muted-foreground mt-1 block">Min</span>
              </div>
              <div>
                <Input
                  placeholder="$2000"
                  type="number"
                  value={filters.priceRange.max}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    priceRange: { ...prev.priceRange, max: e.target.value }
                  }))}
                  className="h-9"
                />
                <span className="text-xs text-muted-foreground mt-1 block">Max</span>
              </div>
            </div>
          </div>

          <div className="border-t border-border"></div>

          {/* Margin Range Filter */}
          <div className="space-y-3">
            <Label className="text-sm font-medium text-muted-foreground">Margin Range (%)</Label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Input
                  placeholder="0"
                  type="number"
                  value={filters.marginRange.min}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    marginRange: { ...prev.marginRange, min: e.target.value }
                  }))}
                  className="h-9"
                />
                <span className="text-xs text-muted-foreground mt-1 block">Min %</span>
              </div>
              <div>
                <Input
                  placeholder="50"
                  type="number"
                  value={filters.marginRange.max}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    marginRange: { ...prev.marginRange, max: e.target.value }
                  }))}
                  className="h-9"
                />
                <span className="text-xs text-muted-foreground mt-1 block">Max %</span>
              </div>
            </div>
          </div>


        </div>

        {/* Footer */}
        <div className="border-t border-border px-6 py-4">
          {/* Filter Summary */}
          {activeFilterCount > 0 && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="text-sm font-medium text-blue-900 mb-2">
                Active Filters ({activeFilterCount}):
              </div>
              <div className="space-y-1 text-xs text-blue-700">
                {filters.carriers.length > 0 && (
                  <div>• Carriers: {filters.carriers.length} selected</div>
                )}
                {filters.customers.length > 0 && (
                  <div>• Customers: {filters.customers.length} selected</div>
                )}
                {(filters.routes.from || filters.routes.to) && (
                  <div>• Route: {filters.routes.from || 'Any'} → {filters.routes.to || 'Any'}</div>
                )}
                {(filters.dateRange.from || filters.dateRange.to) && (
                  <div>• Date: {filters.dateRange.from || 'Any'} to {filters.dateRange.to || 'Any'}</div>
                )}
                {(filters.priceRange.min || filters.priceRange.max) && (
                  <div>• Price: ${filters.priceRange.min || '0'} - ${filters.priceRange.max || '∞'}</div>
                )}
                {(filters.marginRange.min || filters.marginRange.max) && (
                  <div>• Margin: {filters.marginRange.min || '0'}% - {filters.marginRange.max || '∞'}%</div>
                )}
              </div>
            </div>
          )}
          
           <div className="flex gap-3">
             <Button
               onClick={handleApplyFilters}
               disabled={loading || isApplying || isClearing}
               className="flex-1 h-10"
             >
               {isApplying ? (
                 <>
                   <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                   Applying...
                 </>
               ) : (
                 "Apply Filters"
               )}
             </Button>
             <Button
               variant="outline"
               onClick={handleClearAllFilters}
               disabled={loading || isApplying || isClearing}
               className="flex-1 h-10"
             >
               {isClearing ? (
                 <>
                   <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                   Clearing...
                 </>
               ) : (
                 "Clear All"
               )}
             </Button>
           </div>
        </div>
      </div>
    </>
  )
}
