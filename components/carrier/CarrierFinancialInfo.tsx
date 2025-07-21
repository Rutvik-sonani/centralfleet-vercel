"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import {
  DollarSign,
  Edit,
  Save,
  X,
  TrendingUp,
  CreditCard,
  Calendar,
  AlertCircle,
  CheckCircle
} from "lucide-react"

interface FinancialInfo {
  paymentTerms: string
  creditScore?: string
  ratePerMile?: number
  totalRevenue?: number
  averageInvoiceAmount?: number
  paymentHistory?: {
    onTime: number
    late: number
    outstanding: number
  }
}

interface CarrierFinancialInfoProps {
  carrierId: string
  financial: FinancialInfo
  onFinancialUpdate: (updates: Partial<FinancialInfo>) => Promise<boolean>
}

export default function CarrierFinancialInfo({
  carrierId,
  financial,
  onFinancialUpdate
}: CarrierFinancialInfoProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editingData, setEditingData] = useState<FinancialInfo>(financial)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const paymentTermsOptions = [
    "Net 15", "Net 30", "Net 45", "Net 60", "COD", "Prepaid", "Due on Receipt"
  ]

  const creditScoreOptions = [
    "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "Unrated"
  ]

  const validateData = () => {
    const newErrors: Record<string, string> = {}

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
      const updates: Partial<FinancialInfo> = {}
      
      Object.keys(editingData).forEach(key => {
        if (editingData[key as keyof FinancialInfo] !== financial[key as keyof FinancialInfo]) {
          updates[key as keyof FinancialInfo] = editingData[key as keyof FinancialInfo] as any
        }
      })

      if (Object.keys(updates).length > 0) {
        const success = await onFinancialUpdate(updates)
        if (success) {
          setIsEditing(false)
          setErrors({})
        }
      } else {
        setIsEditing(false)
      }
    } catch (error) {
      console.error("Error updating financial info:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setEditingData(financial)
    setIsEditing(false)
    setErrors({})
  }

  const handleInputChange = (field: keyof FinancialInfo, value: any) => {
    setEditingData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }))
    }
  }

  const getCreditScoreColor = (score: string) => {
    const scoreMap: Record<string, string> = {
      'A+': 'green', 'A': 'green', 'A-': 'green',
      'B+': 'blue', 'B': 'blue', 'B-': 'blue',
      'C+': 'yellow', 'C': 'yellow', 'C-': 'yellow',
      'D': 'red', 'Unrated': 'gray'
    }
    return scoreMap[score] || 'gray'
  }

  const getPaymentTermsColor = (terms: string) => {
    if (terms.includes('15')) return 'green'
    if (terms.includes('30')) return 'blue'
    if (terms.includes('45') || terms.includes('60')) return 'yellow'
    if (terms === 'COD' || terms === 'Prepaid') return 'green'
    return 'gray'
  }

  const calculatePaymentScore = () => {
    if (!financial.paymentHistory) return 0
    const { onTime, late, outstanding } = financial.paymentHistory
    const total = onTime + late + outstanding
    if (total === 0) return 0
    return Math.round((onTime / total) * 100)
  }

  const getPaymentScoreStatus = (score: number) => {
    if (score >= 95) return { color: 'green', label: 'Excellent', icon: CheckCircle }
    if (score >= 90) return { color: 'blue', label: 'Good', icon: CheckCircle }
    if (score >= 80) return { color: 'yellow', label: 'Fair', icon: AlertCircle }
    return { color: 'red', label: 'Poor', icon: AlertCircle }
  }

  const paymentScore = calculatePaymentScore()
  const paymentStatus = getPaymentScoreStatus(paymentScore)
  const PaymentIcon = paymentStatus.icon

  return (
    <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-blue-600" />
            Financial Information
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
              <Label htmlFor="paymentTerms">Payment Terms</Label>
              <Select
                value={editingData.paymentTerms}
                onValueChange={(value) => handleInputChange("paymentTerms", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {paymentTermsOptions.map(term => (
                    <SelectItem key={term} value={term}>{term}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="creditScore">Credit Score</Label>
                <Select
                  value={editingData.creditScore || ""}
                  onValueChange={(value) => handleInputChange("creditScore", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select credit score" />
                  </SelectTrigger>
                  <SelectContent>
                    {creditScoreOptions.map(score => (
                      <SelectItem key={score} value={score}>{score}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
          </div>
        ) : (
          // View mode
          <div className="space-y-6">
            {/* Payment Terms & Credit */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Payment Terms:</span>
                  <Badge 
                    variant="outline" 
                    className={`bg-${getPaymentTermsColor(financial.paymentTerms)}-50 text-${getPaymentTermsColor(financial.paymentTerms)}-700 border-${getPaymentTermsColor(financial.paymentTerms)}-200`}
                  >
                    <Calendar className="h-3 w-3 mr-1" />
                    {financial.paymentTerms}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Credit Score:</span>
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-gray-400" />
                    {financial.creditScore ? (
                      <Badge 
                        variant="outline" 
                        className={`bg-${getCreditScoreColor(financial.creditScore)}-50 text-${getCreditScoreColor(financial.creditScore)}-700 border-${getCreditScoreColor(financial.creditScore)}-200`}
                      >
                        {financial.creditScore}
                      </Badge>
                    ) : (
                      <span className="text-sm font-medium">Not rated</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Rate Per Mile:</span>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-gray-400" />
                    <span className="text-sm font-medium">
                      {financial.ratePerMile ? `$${financial.ratePerMile.toFixed(2)}` : "Not set"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Revenue:</span>
                  <span className="text-sm font-medium">
                    {financial.totalRevenue ? `$${financial.totalRevenue.toLocaleString()}` : "N/A"}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment History */}
            {financial.paymentHistory && (
              <div className="pt-4 border-t">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-sm font-medium">Payment History</h4>
                  <div className="flex items-center gap-2">
                    <PaymentIcon className={`h-4 w-4 text-${paymentStatus.color}-600`} />
                    <Badge 
                      variant="outline" 
                      className={`bg-${paymentStatus.color}-50 text-${paymentStatus.color}-700 border-${paymentStatus.color}-200`}
                    >
                      {paymentScore}% {paymentStatus.label}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">On-time payments:</span>
                    <span className="font-medium text-green-600">
                      {financial.paymentHistory.onTime}
                    </span>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Late payments:</span>
                    <span className="font-medium text-yellow-600">
                      {financial.paymentHistory.late}
                    </span>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Outstanding invoices:</span>
                    <span className="font-medium text-red-600">
                      {financial.paymentHistory.outstanding}
                    </span>
                  </div>

                  {/* Payment History Visualization */}
                  <div className="pt-2">
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                      <span>Payment Distribution</span>
                      <span>{paymentScore}% on-time</span>
                    </div>
                    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full flex">
                        <div 
                          className="bg-green-500"
                          style={{ 
                            width: `${(financial.paymentHistory.onTime / (financial.paymentHistory.onTime + financial.paymentHistory.late + financial.paymentHistory.outstanding)) * 100}%` 
                          }}
                        />
                        <div 
                          className="bg-yellow-500"
                          style={{ 
                            width: `${(financial.paymentHistory.late / (financial.paymentHistory.onTime + financial.paymentHistory.late + financial.paymentHistory.outstanding)) * 100}%` 
                          }}
                        />
                        <div 
                          className="bg-red-500"
                          style={{ 
                            width: `${(financial.paymentHistory.outstanding / (financial.paymentHistory.onTime + financial.paymentHistory.late + financial.paymentHistory.outstanding)) * 100}%` 
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="pt-4 border-t">
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="text-xs">
                  <DollarSign className="h-3 w-3 mr-1" />
                  View Invoices
                </Button>
                <Button variant="outline" size="sm" className="text-xs">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Payment Report
                </Button>
                <Button variant="outline" size="sm" className="text-xs">
                  <CreditCard className="h-3 w-3 mr-1" />
                  Credit Check
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}