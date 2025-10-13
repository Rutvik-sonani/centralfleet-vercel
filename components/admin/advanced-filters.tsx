"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { X, Star, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface AdvancedFiltersProps {
  isOpen: boolean
  onClose: () => void
  onApplyFilters: (filters: FilterState) => void
  onClearFilters: () => void
  carriers: string[]
  routes: string[]
  loading?: boolean
}

interface FilterState {
  carriers: string[]
  routes: string[]
  vehicleTypes: string[]
  priceRange: {
    min: string
    max: string
  }
  validUntil: {
    preset: string
    from: string
    to: string
  }
  status: string[]
  expiryType: string
}

const VEHICLE_TYPES = [
  { id: "small", label: "Small" },
  { id: "medium", label: "Medium" },
  { id: "large", label: "Large" },
  { id: "xlarge", label: "X Large" },
  { id: "other", label: "Other" }
]

const STATUS_OPTIONS = [
  { id: "fresh", label: "Fresh" },
  { id: "active", label: "Active" },
  { id: "used", label: "Used" },
  { id: "expired", label: "Expired" }
]

const VALID_UNTIL_PRESETS = [
  { value: "all", label: "All" },
  { value: "today", label: "Today" },
  { value: "next7days", label: "Next 7 Days" },
  { value: "next30days", label: "Next 30 Days" },
  { value: "expired", label: "Expired Only" },
  { value: "custom", label: "Custom range" }
]

export default function AdvancedFilters({
  isOpen,
  onClose,
  onApplyFilters,
  onClearFilters,
  carriers,
  routes,
  loading = false
}: AdvancedFiltersProps) {
  const [filters, setFilters] = useState<FilterState>({
    carriers: [],
    routes: [],
    vehicleTypes: [],
    priceRange: { min: "", max: "" },
    validUntil: { preset: "all", from: "", to: "" },
    status: [],
    expiryType: "all"
  })

  const [carrierSearch, setCarrierSearch] = useState("")
  const [routeSearch, setRouteSearch] = useState("")
  const [routeSuggestions, setRouteSuggestions] = useState<string[]>([])
  const [showRouteSuggestions, setShowRouteSuggestions] = useState(false)
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null)
  const [isSearchingRoutes, setIsSearchingRoutes] = useState(false)

  const filteredCarriers = carriers.filter(carrier =>
    carrier.toLowerCase().includes(carrierSearch.toLowerCase())
  )

  const filteredRoutes = routes.filter(route =>
    route.toLowerCase().includes(routeSearch.toLowerCase())
  )

  // Handle route search with dynamic suggestions and debouncing
  const handleRouteSearch = (searchTerm: string) => {
    setRouteSearch(searchTerm)
    
    // Clear existing timeout
    if (searchTimeout) {
      clearTimeout(searchTimeout)
    }
    
    if (searchTerm.length > 1) {
      // Show loading state
      setIsSearchingRoutes(true)
      setShowRouteSuggestions(true)
      
      // Debounce the API call
      const timeout = setTimeout(async () => {
        try {
          // Fetch dynamic routes from API
          const response = await fetch(`/api/admin/routes?search=${encodeURIComponent(searchTerm)}&limit=10`)
          const data = await response.json()
          
          if (data.success) {
            setRouteSuggestions(data.routes)
          } else {
            // Fallback to local filtering
            const suggestions = routes.filter(route => {
              const [pickup, delivery] = route.split(' → ')
              return pickup.toLowerCase().includes(searchTerm.toLowerCase()) || 
                     delivery.toLowerCase().includes(searchTerm.toLowerCase())
            })
            setRouteSuggestions(suggestions)
          }
        } catch (error) {
          console.error('Error fetching route suggestions:', error)
          // Fallback to local filtering
          const suggestions = routes.filter(route => {
            const [pickup, delivery] = route.split(' → ')
            return pickup.toLowerCase().includes(searchTerm.toLowerCase()) || 
                   delivery.toLowerCase().includes(searchTerm.toLowerCase())
          })
          setRouteSuggestions(suggestions)
        } finally {
          setIsSearchingRoutes(false)
        }
      }, 300) // 300ms debounce
      
      setSearchTimeout(timeout)
    } else {
      setRouteSuggestions([])
      setShowRouteSuggestions(false)
      setIsSearchingRoutes(false)
    }
  }

  // Handle preset date selection
  const handleValidUntilPreset = (preset: string) => {
    const today = new Date()
    let fromDate = ""
    let toDate = ""

    switch (preset) {
      case "today":
        fromDate = today.toISOString().split('T')[0]
        toDate = today.toISOString().split('T')[0]
        break
      case "next7days":
        fromDate = today.toISOString().split('T')[0]
        const nextWeek = new Date(today)
        nextWeek.setDate(today.getDate() + 7)
        toDate = nextWeek.toISOString().split('T')[0]
        break
      case "next30days":
        fromDate = today.toISOString().split('T')[0]
        const nextMonth = new Date(today)
        nextMonth.setDate(today.getDate() + 30)
        toDate = nextMonth.toISOString().split('T')[0]
        break
      case "expired":
        const pastDate = new Date(today)
        pastDate.setDate(today.getDate() - 1)
        fromDate = pastDate.toISOString().split('T')[0]
        toDate = pastDate.toISOString().split('T')[0]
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
      validUntil: {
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

  const handleRouteToggle = (route: string) => {
    setFilters(prev => ({
      ...prev,
      routes: prev.routes.includes(route)
        ? prev.routes.filter(r => r !== route)
        : [...prev.routes, route]
    }))
  }

  const handleVehicleTypeToggle = (vehicleType: string) => {
    setFilters(prev => ({
      ...prev,
      vehicleTypes: prev.vehicleTypes.includes(vehicleType)
        ? prev.vehicleTypes.filter(v => v !== vehicleType)
        : [...prev.vehicleTypes, vehicleType]
    }))
  }

  const handleStatusToggle = (status: string) => {
    setFilters(prev => ({
      ...prev,
      status: prev.status.includes(status)
        ? prev.status.filter(s => s !== status)
        : [...prev.status, status]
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

  const handleSelectAllRoutes = () => {
    setFilters(prev => ({
      ...prev,
      routes: filteredRoutes
    }))
  }

  const handleClearRoutes = () => {
    setFilters(prev => ({
      ...prev,
      routes: []
    }))
  }

  const handleApplyFilters = () => {
    // Validate price range
    if (filters.priceRange.min && filters.priceRange.max) {
      const min = parseFloat(filters.priceRange.min)
      const max = parseFloat(filters.priceRange.max)
      if (min > max) {
        toast.error("Minimum price cannot be greater than maximum price")
        return
      }
    }

    // Validate date range
    if (filters.validUntil.from && filters.validUntil.to) {
      const fromDate = new Date(filters.validUntil.from)
      const toDate = new Date(filters.validUntil.to)
      if (fromDate > toDate) {
        toast.error("From date cannot be after To date")
        return
      }
    }

    // Check if any filters are applied
    const hasFilters = 
      filters.carriers.length > 0 ||
      filters.routes.length > 0 ||
      filters.vehicleTypes.length > 0 ||
      filters.priceRange.min !== "" ||
      filters.priceRange.max !== "" ||
      filters.validUntil.from !== "" ||
      filters.validUntil.to !== "" ||
      filters.status.length > 0 ||
      filters.expiryType !== "all"

    if (!hasFilters) {
      toast.info("Please select at least one filter option")
      return
    }

    onApplyFilters(filters)
    toast.success("Filters applied successfully")
  }

  const handleClearAllFilters = () => {
    setFilters({
      carriers: [],
      routes: [],
      vehicleTypes: [],
      priceRange: { min: "", max: "" },
      validUntil: { preset: "all", from: "", to: "" },
      status: [],
      expiryType: "all"
    })
    setCarrierSearch("")
    setRouteSearch("")
    setRouteSuggestions([])
    setShowRouteSuggestions(false)
    setIsSearchingRoutes(false)
    onClearFilters()
    toast.success("All filters cleared")
  }

  // Calculate active filter count
  const getActiveFilterCount = () => {
    let count = 0
    if (filters.carriers.length > 0) count++
    if (filters.routes.length > 0) count++
    if (filters.vehicleTypes.length > 0) count++
    if (filters.priceRange.min !== "" || filters.priceRange.max !== "") count++
    if (filters.validUntil.from !== "" || filters.validUntil.to !== "") count++
    if (filters.status.length > 0) count++
    if (filters.expiryType !== "all") count++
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
      if (!target.closest('.route-suggestions') && !target.closest('input[placeholder*="routes"]')) {
        setShowRouteSuggestions(false)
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

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout)
      }
    }
  }, [searchTimeout])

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
                  className="text-sm cursor-pointer flex-1 flex items-center gap-2"
                >
                  {carrier}
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 rounded-full text-xs font-medium">
                    <Star className="h-3 w-3 fill-current" />
                    Recommended
                  </span>
                </Label>
              </div>
            ))}
          </div>
          
          {/* Selected Carriers Display */}
          {filters.carriers.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs text-muted-foreground">
                Selected carriers ({filters.carriers.length}):
              </div>
              <div className="max-h-32 overflow-y-auto border border-border rounded-lg p-2 space-y-1">
                {filters.carriers.map((carrier, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between text-xs bg-gray-50 px-2 py-1 rounded"
                  >
                    <span className="flex-1 truncate">{carrier}</span>
                    <button
                      onClick={() => handleCarrierToggle(carrier)}
                      className="ml-2 text-red-500 hover:text-red-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-border"></div>

        {/* Route Filter */}
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground">Route</Label>
          <div className="relative">
            <Input
              placeholder="Type to search routes..."
              value={routeSearch}
              onChange={(e) => handleRouteSearch(e.target.value)}
              onFocus={() => setShowRouteSuggestions(routeSuggestions.length > 0 || isSearchingRoutes)}
              className="h-9"
            />
            {isSearchingRoutes && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
              </div>
            )}
            {/* Route Suggestions Dropdown */}
            {showRouteSuggestions && (
              <div className="route-suggestions absolute top-full left-0 right-0 mt-1 bg-white border border-border rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                {isSearchingRoutes ? (
                  <div className="px-3 py-4 flex items-center justify-center text-sm text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Searching routes...
                  </div>
                ) : routeSuggestions.length > 0 ? (
                  routeSuggestions.map((route, index) => (
                    <div
                      key={index}
                      className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-sm border-b border-gray-100 last:border-b-0 flex items-center space-x-2"
                      onClick={() => {
                        handleRouteToggle(route)
                        setRouteSearch("") // Clear search after selection
                        setShowRouteSuggestions(false)
                      }}
                    >
                      <Checkbox
                        checked={filters.routes.includes(route)}
                        onChange={() => handleRouteToggle(route)}
                        className="pointer-events-none"
                      />
                      <span className="flex-1">{route}</span>
                    </div>
                  ))
                ) : routeSearch.length > 1 ? (
                  <div className="px-3 py-4 text-sm text-gray-500 text-center">
                    No routes found for "{routeSearch}"
                  </div>
                ) : null}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSelectAllRoutes}
              className="flex-1 text-xs h-8"
            >
              Select All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearRoutes}
              className="flex-1 text-xs h-8"
            >
              Clear
            </Button>
          </div>
          
          {/* Selected Routes Display */}
          {filters.routes.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs text-muted-foreground">
                Selected routes ({filters.routes.length}):
              </div>
              <div className="max-h-32 overflow-y-auto border border-border rounded-lg p-2 space-y-1">
                {filters.routes.map((route, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between text-xs bg-gray-50 px-2 py-1 rounded"
                  >
                    <span className="flex-1 truncate">{route}</span>
                    <button
                      onClick={() => handleRouteToggle(route)}
                      className="ml-2 text-red-500 hover:text-red-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-border"></div>

        {/* Vehicle Type Filter */}
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground">Vehicle Type</Label>
          <div className="flex flex-wrap gap-3">
            {VEHICLE_TYPES.map((vehicle) => (
              <div key={vehicle.id} className="flex items-center space-x-2">
                <Checkbox
                  id={`vehicle-${vehicle.id}`}
                  checked={filters.vehicleTypes.includes(vehicle.id)}
                  onCheckedChange={() => handleVehicleTypeToggle(vehicle.id)}
                />
                <Label htmlFor={`vehicle-${vehicle.id}`} className="text-sm cursor-pointer">
                  {vehicle.label}
                </Label>
              </div>
            ))}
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

        {/* Valid Until Filter */}
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground">Valid Until</Label>
          <Select
            value={filters.validUntil.preset}
            onValueChange={handleValidUntilPreset}
          >
            <SelectTrigger className="w-fit h-9">
              <SelectValue placeholder="Quick presets..." />
            </SelectTrigger>
            <SelectContent>
              {VALID_UNTIL_PRESETS.map((preset) => (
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
                value={filters.validUntil.from}
                onChange={(e) => setFilters(prev => ({
                  ...prev,
                  validUntil: { ...prev.validUntil, from: e.target.value }
                }))}
                className="h-9"
              />
              <span className="text-xs text-muted-foreground mt-1 block">From</span>
            </div>
            <div>
              <Input
                type="date"
                value={filters.validUntil.to}
                onChange={(e) => setFilters(prev => ({
                  ...prev,
                  validUntil: { ...prev.validUntil, to: e.target.value }
                }))}
                className="h-9"
              />
              <span className="text-xs text-muted-foreground mt-1 block">To</span>
            </div>
          </div>
        </div>

        <div className="border-t border-border"></div>

        {/* Status Filter */}
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground">Status</Label>
          <div className="flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((status) => (
              <Button
                key={status.id}
                variant={filters.status.includes(status.id) ? "default" : "secondary"}
                size="sm"
                onClick={() => handleStatusToggle(status.id)}
                className="px-4 py-2 rounded-full text-sm font-medium"
              >
                {status.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="border-t border-border"></div>

        {/* Expiry Type Filter */}
        <div className="space-y-3">
          <Label className="text-sm font-medium text-muted-foreground">Expiry Type</Label>
          <RadioGroup
            value={filters.expiryType}
            onValueChange={(value) => setFilters(prev => ({
              ...prev,
              expiryType: value
            }))}
            className="grid gap-3"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="all" id="expiry-all" />
              <Label htmlFor="expiry-all" className="text-sm cursor-pointer">All</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="has-expiry" id="expiry-has" />
              <Label htmlFor="expiry-has" className="text-sm cursor-pointer">Has expiry date</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="no-expiry" id="expiry-no" />
              <Label htmlFor="expiry-no" className="text-sm cursor-pointer">No expiry</Label>
            </div>
          </RadioGroup>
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
              {filters.routes.length > 0 && (
                <div>• Routes: {filters.routes.length} selected</div>
              )}
              {filters.vehicleTypes.length > 0 && (
                <div>• Vehicle Types: {filters.vehicleTypes.join(', ')}</div>
              )}
              {(filters.priceRange.min || filters.priceRange.max) && (
                <div>• Price: ${filters.priceRange.min || '0'} - ${filters.priceRange.max || '∞'}</div>
              )}
              {(filters.validUntil.from || filters.validUntil.to) && (
                <div>• Valid Until: {filters.validUntil.from || 'Any'} to {filters.validUntil.to || 'Any'}</div>
              )}
              {filters.status.length > 0 && (
                <div>• Status: {filters.status.join(', ')}</div>
              )}
              {filters.expiryType !== 'all' && (
                <div>• Expiry Type: {filters.expiryType}</div>
              )}
            </div>
          </div>
        )}
        
        <div className="flex gap-3">
          <Button
            onClick={handleApplyFilters}
            disabled={loading}
            className="flex-1 h-10"
          >
            Apply Filters
          </Button>
          <Button
            variant="outline"
            onClick={handleClearAllFilters}
            disabled={loading}
            className="flex-1 h-10"
          >
            Clear All
          </Button>
        </div>
      </div>
      </div>
    </>
  )
}
