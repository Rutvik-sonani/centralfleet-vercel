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
  routes: {
    from: string
    to: string
  }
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
    routes: { from: "", to: "" },
    vehicleTypes: [],
    priceRange: { min: "", max: "" },
    validUntil: { preset: "all", from: "", to: "" },
    status: [],
    expiryType: "all"
  })

  const [carrierSearch, setCarrierSearch] = useState("")
  const [fromSuggestions, setFromSuggestions] = useState<string[]>([])
  const [toSuggestions, setToSuggestions] = useState<string[]>([])
  const [showFromSuggestions, setShowFromSuggestions] = useState(false)
  const [showToSuggestions, setShowToSuggestions] = useState(false)
  const [isSearchingFrom, setIsSearchingFrom] = useState(false)
  const [isSearchingTo, setIsSearchingTo] = useState(false)
  const [fromSearchTimeout, setFromSearchTimeout] = useState<NodeJS.Timeout | null>(null)
  const [toSearchTimeout, setToSearchTimeout] = useState<NodeJS.Timeout | null>(null)

  const filteredCarriers = carriers.filter(carrier =>
    carrier.toLowerCase().includes(carrierSearch.toLowerCase())
  )
  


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

  

  const handleClearRoutes = () => {
    setFilters(prev => ({
      ...prev,
      routes: { from: "", to: "" }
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
      filters.routes.from !== "" ||
      filters.routes.to !== "" ||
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
      routes: { from: "", to: "" },
      vehicleTypes: [],
      priceRange: { min: "", max: "" },
      validUntil: { preset: "all", from: "", to: "" },
      status: [],
      expiryType: "all"
    })
    setCarrierSearch("")
    setFromSuggestions([])
    setToSuggestions([])
    setShowFromSuggestions(false)
    setShowToSuggestions(false)
    setIsSearchingFrom(false)
    setIsSearchingTo(false)
    onClearFilters()
    toast.success("All filters cleared")
  }

  // Calculate active filter count
  const getActiveFilterCount = () => {
    let count = 0
    if (filters.carriers.length > 0) count++
    if (filters.routes.from !== "" || filters.routes.to !== "") count++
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
              {(filters.routes.from || filters.routes.to) && (
                <div>• Route: {filters.routes.from || 'Any'} → {filters.routes.to || 'Any'}</div>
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
