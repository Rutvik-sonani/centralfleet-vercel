"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  Building,
  Edit,
  Save,
  X,
  ExternalLink,
  Calendar,
  Briefcase,
  Globe,
  TrendingUp
} from "lucide-react"

interface BusinessInfo {
  businessType?: string
  yearEstablished?: number
  website?: string
  capacity: number
  ratePerMile?: number
  totalLoads: number
  activeLoads: number
  availableCapacity: number
}

interface CarrierBusinessInfoProps {
  carrierId: string
  businessInfo: BusinessInfo
  onBusinessInfoUpdate: (updates: Partial<BusinessInfo>) => Promise<boolean>
}

export default function CarrierBusinessInfo({
  carrierId,
  businessInfo,
  onBusinessInfoUpdate
}: CarrierBusinessInfoProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editingData, setEditingData] = useState<BusinessInfo>(businessInfo)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const businessTypes = [
    "Corporation",
    "Partnership", 
    "Sole Proprietorship",
    "Limited Liability Company",
    "Limited Partnership",
    "Professional Corporation"
  ]

  const validateData = () => {
    const newErrors: Record<string, string> = {}

    if (editingData.yearEstablished && 
        (editingData.yearEstablished < 1900 || editingData.yearEstablished > new Date().getFullYear())) {
      newErrors.yearEstablished = "Invalid year"
    }

    if (editingData.website && editingData.website.trim() && 
        !editingData.website.match(/^https?:\/\/.+\..+/)) {
      newErrors.website = "Invalid website URL"
    }

    if (editingData.capacity < 0) {
      newErrors.capacity = "Capacity cannot be negative"
    }

    if (editingData.ratePerMile && editingData.ratePerMile < 0) {
      newErrors.ratePerMile = "Rate cannot be negative"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validateData()) {
      return
    }

    setIsSaving(true)
    
    try {
      const updates: Partial<BusinessInfo> = {}
      
      Object.keys(editingData).forEach(key => {
        if (editingData[key as keyof BusinessInfo] !== businessInfo[key as keyof BusinessInfo]) {
          updates[key as keyof BusinessInfo] = editingData[key as keyof BusinessInfo] as any
        }
      })

      if (Object.keys(updates).length > 0) {
        const success = await onBusinessInfoUpdate(updates)
        if (success) {
          setIsEditing(false)
          setErrors({})
        }
      } else {
        setIsEditing(false)
      }
    } catch (error) {
      console.error("Error updating business info:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setEditingData(businessInfo)
    setIsEditing(false)
    setErrors({})
  }

  const handleInputChange = (field: keyof BusinessInfo, value: any) => {
    setEditingData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }))
    }
  }

  const getBusinessAge = () => {
    if (!businessInfo.yearEstablished) return null
    const age = new Date().getFullYear() - businessInfo.yearEstablished
    return age
  }

  const getCapacityUtilization = () => {
    if (businessInfo.capacity === 0) return 0
    return Math.round((businessInfo.activeLoads / businessInfo.capacity) * 100)
  }

  const openWebsite = () => {
    if (businessInfo.website) {
      window.open(businessInfo.website, '_blank')
    }
  }

  return (
    <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5 text-blue-600" />
            Business Information
          </CardTitle>
          {!isEditing ? (
            <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
              <Edit className="h-4 w-4" />
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-1" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
              </Button>
              <Button variant="outline" size="sm" onClick={handleCancel}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {isEditing ? (
          // Edit mode
          <div className="space-y-4">
            <div>
              <Label htmlFor="businessType">Business Type</Label>
              <Select
                value={editingData.businessType || ""}
                onValueChange={(value) => handleInputChange("businessType", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select business type" />
                </SelectTrigger>
                <SelectContent>
                  {businessTypes.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="yearEstablished">Year Established</Label>
                <Input
                  id="yearEstablished"
                  type="number"
                  value={editingData.yearEstablished || ""}
                  onChange={(e) => handleInputChange("yearEstablished", parseInt(e.target.value) || undefined)}
                  placeholder="2020"
                  min="1900"
                  max={new Date().getFullYear()}
                  className={errors.yearEstablished ? "border-red-500" : ""}
                />
                {errors.yearEstablished && (
                  <p className="text-sm text-red-600 mt-1">{errors.yearEstablished}</p>
                )}
              </div>
              <div>
                <Label htmlFor="capacity">Fleet Capacity</Label>
                <Input
                  id="capacity"
                  type="number"
                  value={editingData.capacity}
                  onChange={(e) => handleInputChange("capacity", parseInt(e.target.value) || 0)}
                  placeholder="Number of vehicles"
                  min="0"
                  className={errors.capacity ? "border-red-500" : ""}
                />
                {errors.capacity && (
                  <p className="text-sm text-red-600 mt-1">{errors.capacity}</p>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                value={editingData.website || ""}
                onChange={(e) => handleInputChange("website", e.target.value)}
                placeholder="https://www.company.com"
                type="url"
                className={errors.website ? "border-red-500" : ""}
              />
              {errors.website && (
                <p className="text-sm text-red-600 mt-1">{errors.website}</p>
              )}
            </div>

            <div>
              <Label htmlFor="ratePerMile">Rate Per Mile ($)</Label>
              <Input
                id="ratePerMile"
                type="number"
                step="0.01"
                value={editingData.ratePerMile || ""}
                onChange={(e) => handleInputChange("ratePerMile", parseFloat(e.target.value) || undefined)}
                placeholder="1.50"
                min="0"
                className={errors.ratePerMile ? "border-red-500" : ""}
              />
              {errors.ratePerMile && (
                <p className="text-sm text-red-600 mt-1">{errors.ratePerMile}</p>
              )}
            </div>
          </div>
        ) : (
          // View mode
          <div className="space-y-6">
            {/* Business Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Business Type:</span>
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-gray-400" />
                    <span className="text-sm font-medium">
                      {businessInfo.businessType || "Not specified"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Established:</span>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-sm font-medium">
                      {businessInfo.yearEstablished ? (
                        <>
                          {businessInfo.yearEstablished}
                          {getBusinessAge() && (
                            <span className="text-gray-500 ml-1">
                              ({getBusinessAge()} years)
                            </span>
                          )}
                        </>
                      ) : (
                        "Not specified"
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Website:</span>
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-gray-400" />
                    {businessInfo.website ? (
                      <Button
                        variant="link"
                        size="sm"
                        onClick={openWebsite}
                        className="text-sm font-medium p-0 h-auto text-blue-600 hover:text-blue-800"
                      >
                        Visit Website
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </Button>
                    ) : (
                      <span className="text-sm font-medium">Not specified</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Fleet Capacity:</span>
                  <span className="text-sm font-medium">{businessInfo.capacity} vehicles</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Rate Per Mile:</span>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-gray-400" />
                    <span className="text-sm font-medium">
                      {businessInfo.ratePerMile ? `$${businessInfo.ratePerMile.toFixed(2)}` : "Not set"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Loads:</span>
                  <span className="text-sm font-medium">{businessInfo.totalLoads.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Capacity Overview */}
            <div className="pt-4 border-t">
              <h4 className="text-sm font-medium mb-3">Capacity Overview</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Active Loads:</span>
                  <Badge variant="secondary" className="bg-purple-50 text-purple-700 border-purple-200">
                    {businessInfo.activeLoads} / {businessInfo.capacity}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Available Capacity:</span>
                  <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200">
                    {businessInfo.availableCapacity} vehicles
                  </Badge>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Utilization:</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-600 transition-all duration-300"
                        style={{ width: `${Math.min(getCapacityUtilization(), 100)}%` }}
                      />
                    </div>
                    <span className="font-medium">{getCapacityUtilization()}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}