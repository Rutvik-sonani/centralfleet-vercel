"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Shield,
  Edit,
  Save,
  X,
  AlertTriangle,
  CheckCircle,
  Calendar,
  DollarSign,
  FileText
} from "lucide-react"

interface InsuranceInfo {
  company?: string
  liabilityCoverage?: string
  cargoCoverage?: string
  autoCoverage?: string
  expiry: string
}

interface CarrierInsuranceInfoProps {
  carrierId: string
  insurance: InsuranceInfo
  onInsuranceUpdate: (updates: Partial<InsuranceInfo>) => Promise<boolean>
}

export default function CarrierInsuranceInfo({
  carrierId,
  insurance,
  onInsuranceUpdate
}: CarrierInsuranceInfoProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editingData, setEditingData] = useState<InsuranceInfo>(insurance)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const validateData = () => {
    const newErrors: Record<string, string> = {}

    if (!editingData.expiry) {
      newErrors.expiry = "Insurance expiry date is required"
    } else {
      const expiryDate = new Date(editingData.expiry)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      if (expiryDate < today) {
        newErrors.expiry = "Insurance has expired"
      }
    }

    // Validate coverage amounts if provided
    const coverageFields = ['liabilityCoverage', 'cargoCoverage', 'autoCoverage']
    coverageFields.forEach(field => {
      const value = editingData[field as keyof InsuranceInfo] as string
      if (value && value.trim()) {
        // Remove currency symbols and commas for validation
        const numericValue = value.replace(/[$,]/g, '')
        if (isNaN(Number(numericValue)) || Number(numericValue) < 0) {
          newErrors[field] = "Invalid coverage amount"
        }
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validateData()) {
      return
    }

    setIsSaving(true)
    
    try {
      const updates: Partial<InsuranceInfo> = {}
      
      Object.keys(editingData).forEach(key => {
        if (editingData[key as keyof InsuranceInfo] !== insurance[key as keyof InsuranceInfo]) {
          updates[key as keyof InsuranceInfo] = editingData[key as keyof InsuranceInfo]
        }
      })

      if (Object.keys(updates).length > 0) {
        const success = await onInsuranceUpdate(updates)
        if (success) {
          setIsEditing(false)
          setErrors({})
        }
      } else {
        setIsEditing(false)
      }
    } catch (error) {
      console.error("Error updating insurance info:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setEditingData(insurance)
    setIsEditing(false)
    setErrors({})
  }

  const handleInputChange = (field: keyof InsuranceInfo, value: string) => {
    setEditingData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }))
    }
  }

  const getExpiryStatus = () => {
    if (!insurance.expiry) {
      return { status: 'unknown', message: 'No expiry date set', color: 'gray' }
    }

    const expiryDate = new Date(insurance.expiry)
    const today = new Date()
    const daysDiff = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

    if (daysDiff < 0) {
      return { 
        status: 'expired', 
        message: `Expired ${Math.abs(daysDiff)} days ago`, 
        color: 'red',
        icon: AlertTriangle
      }
    } else if (daysDiff <= 30) {
      return { 
        status: 'expiring', 
        message: `Expires in ${daysDiff} days`, 
        color: 'yellow',
        icon: AlertTriangle
      }
    } else if (daysDiff <= 90) {
      return { 
        status: 'renewal_due', 
        message: `Expires in ${daysDiff} days`, 
        color: 'blue',
        icon: Calendar
      }
    } else {
      return { 
        status: 'valid', 
        message: `Valid until ${expiryDate.toLocaleDateString()}`, 
        color: 'green',
        icon: CheckCircle
      }
    }
  }

  const formatCoverage = (coverage?: string) => {
    if (!coverage || !coverage.trim()) return "Not specified"
    
    // If it's already formatted with $, return as is
    if (coverage.includes('$')) return coverage
    
    // Try to parse as number and format
    const numericValue = coverage.replace(/[,$]/g, '')
    if (!isNaN(Number(numericValue))) {
      return `$${Number(numericValue).toLocaleString()}`
    }
    
    return coverage
  }

  const expiryStatus = getExpiryStatus()
  const StatusIcon = expiryStatus.icon || CheckCircle

  return (
    <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            Insurance & Compliance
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
        {/* Insurance Status */}
        <div className="flex items-center justify-between p-3 border rounded-lg bg-gray-50">
          <div className="flex items-center gap-3">
            <StatusIcon className={`h-5 w-5 text-${expiryStatus.color}-600`} />
            <div>
              <p className="font-medium text-gray-900">Insurance Status</p>
              <p className={`text-sm text-${expiryStatus.color}-600`}>
                {expiryStatus.message}
              </p>
            </div>
          </div>
          <Badge 
            variant="outline" 
            className={`bg-${expiryStatus.color}-50 text-${expiryStatus.color}-700 border-${expiryStatus.color}-200`}
          >
            {expiryStatus.status.replace('_', ' ').toUpperCase()}
          </Badge>
        </div>

        {isEditing ? (
          // Edit mode
          <div className="space-y-4">
            <div>
              <Label htmlFor="company">Insurance Company</Label>
              <Input
                id="company"
                value={editingData.company || ""}
                onChange={(e) => handleInputChange("company", e.target.value)}
                placeholder="Insurance provider name"
              />
            </div>

            <div>
              <Label htmlFor="expiry">Insurance Expiry Date *</Label>
              <Input
                id="expiry"
                type="date"
                value={editingData.expiry}
                onChange={(e) => handleInputChange("expiry", e.target.value)}
                className={errors.expiry ? "border-red-500" : ""}
              />
              {errors.expiry && (
                <p className="text-sm text-red-600 mt-1">{errors.expiry}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="liabilityCoverage">Liability Coverage</Label>
                <Input
                  id="liabilityCoverage"
                  value={editingData.liabilityCoverage || ""}
                  onChange={(e) => handleInputChange("liabilityCoverage", e.target.value)}
                  placeholder="$1,000,000"
                  className={errors.liabilityCoverage ? "border-red-500" : ""}
                />
                {errors.liabilityCoverage && (
                  <p className="text-sm text-red-600 mt-1">{errors.liabilityCoverage}</p>
                )}
              </div>

              <div>
                <Label htmlFor="cargoCoverage">Cargo Coverage</Label>
                <Input
                  id="cargoCoverage"
                  value={editingData.cargoCoverage || ""}
                  onChange={(e) => handleInputChange("cargoCoverage", e.target.value)}
                  placeholder="$100,000"
                  className={errors.cargoCoverage ? "border-red-500" : ""}
                />
                {errors.cargoCoverage && (
                  <p className="text-sm text-red-600 mt-1">{errors.cargoCoverage}</p>
                )}
              </div>

              <div>
                <Label htmlFor="autoCoverage">Auto Coverage</Label>
                <Input
                  id="autoCoverage"
                  value={editingData.autoCoverage || ""}
                  onChange={(e) => handleInputChange("autoCoverage", e.target.value)}
                  placeholder="$1,000,000"
                  className={errors.autoCoverage ? "border-red-500" : ""}
                />
                {errors.autoCoverage && (
                  <p className="text-sm text-red-600 mt-1">{errors.autoCoverage}</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          // View mode
          <div className="space-y-4">
            {/* Insurance Company */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Insurance Company:</span>
              <span className="text-sm font-medium">
                {insurance.company || "Not specified"}
              </span>
            </div>

            {/* Expiry Date */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Policy Expires:</span>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-400" />
                <span className="text-sm font-medium">
                  {insurance.expiry ? new Date(insurance.expiry).toLocaleDateString() : "Not set"}
                </span>
              </div>
            </div>

            {/* Coverage Details */}
            <div className="space-y-3 pt-2 border-t">
              <h4 className="text-sm font-medium text-gray-900">Coverage Details</h4>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Liability Coverage:</span>
                  <span className="font-medium">{formatCoverage(insurance.liabilityCoverage)}</span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Cargo Coverage:</span>
                  <span className="font-medium">{formatCoverage(insurance.cargoCoverage)}</span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Auto Coverage:</span>
                  <span className="font-medium">{formatCoverage(insurance.autoCoverage)}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t">
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="text-xs">
                  <FileText className="h-3 w-3 mr-1" />
                  View Certificate
                </Button>
                <Button variant="outline" size="sm" className="text-xs">
                  <Calendar className="h-3 w-3 mr-1" />
                  Request Renewal
                </Button>
                <Button variant="outline" size="sm" className="text-xs">
                  <DollarSign className="h-3 w-3 mr-1" />
                  Update Coverage
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}