"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  CheckCircle,
  Star,
  Shield,
  Edit,
  Save,
  X,
  AlertTriangle,
  Clock,
  Ban
} from "lucide-react"

interface CarrierStatusManagerProps {
  carrierId: string
  currentStatus: "active" | "inactive" | "pending" | "suspended"
  preferred: boolean
  verified: boolean
  rating: number
  joinedDate: string
  lastActive: string
  notes?: string
  onStatusUpdate: (updates: {
    status?: string
    preferred?: boolean
    verified?: boolean
    notes?: string
  }) => Promise<boolean>
}

export default function CarrierStatusManager({
  carrierId,
  currentStatus,
  preferred,
  verified,
  rating,
  joinedDate,
  lastActive,
  notes,
  onStatusUpdate
}: CarrierStatusManagerProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editingData, setEditingData] = useState({
    status: currentStatus,
    preferred,
    verified,
    notes: notes || ""
  })
  const [isSaving, setIsSaving] = useState(false)

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "active":
        return {
          color: "bg-green-100 text-green-800 border-green-200",
          icon: CheckCircle,
          description: "Carrier is active and available for shipments"
        }
      case "inactive":
        return {
          color: "bg-gray-100 text-gray-800 border-gray-200",
          icon: Ban,
          description: "Carrier is temporarily inactive"
        }
      case "suspended":
        return {
          color: "bg-red-100 text-red-800 border-red-200",
          icon: AlertTriangle,
          description: "Carrier access is suspended"
        }
      case "pending":
        return {
          color: "bg-yellow-100 text-yellow-800 border-yellow-200",
          icon: Clock,
          description: "Carrier registration is pending approval"
        }
      default:
        return {
          color: "bg-gray-100 text-gray-800 border-gray-200",
          icon: Ban,
          description: "Unknown status"
        }
    }
  }

  const getRatingStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${
          i < Math.floor(rating)
            ? "text-yellow-400 fill-current"
            : "text-gray-300"
        }`}
      />
    ))
  }

  const handleSave = async () => {
    setIsSaving(true)
    
    try {
      const updates: any = {}
      
      if (editingData.status !== currentStatus) {
        updates.status = editingData.status
      }
      if (editingData.preferred !== preferred) {
        updates.preferred = editingData.preferred
      }
      if (editingData.verified !== verified) {
        updates.verified = editingData.verified
      }
      if (editingData.notes !== (notes || "")) {
        updates.notes = editingData.notes
      }

      if (Object.keys(updates).length > 0) {
        const success = await onStatusUpdate(updates)
        if (success) {
          setIsEditing(false)
        }
      } else {
        setIsEditing(false)
      }
    } catch (error) {
      console.error("Error updating carrier status:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setEditingData({
      status: currentStatus,
      preferred,
      verified,
      notes: notes || ""
    })
    setIsEditing(false)
  }

  const statusConfig = getStatusConfig(editingData.status)
  const StatusIcon = statusConfig.icon

  return (
    <Card className="bg-white/95 backdrop-blur-xl border border-gray-200/60 shadow-lg shadow-slate-200/50">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            Carrier Status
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
        {/* Current Status */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Current Status</Label>
          {isEditing ? (
            <div className="space-y-2">
              <Select
                value={editingData.status}
                onValueChange={(value) =>
                  setEditingData({ ...editingData, status: value as any })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">{statusConfig.description}</p>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Badge className={`${statusConfig.color} border flex items-center gap-1.5 px-3 py-1`}>
                <StatusIcon className="h-3.5 w-3.5" />
                {currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1)}
              </Badge>
              <span className="text-sm text-gray-600">{statusConfig.description}</span>
            </div>
          )}
        </div>

        {/* Rating */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Performance Rating</Label>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              {getRatingStars(rating)}
            </div>
            <span className="text-lg font-semibold text-gray-900">{rating}</span>
            <span className="text-sm text-gray-500">out of 5.0</span>
          </div>
        </div>

        {/* Carrier Flags */}
        <div className="space-y-4">
          <Label className="text-sm font-medium">Carrier Classification</Label>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {isEditing ? (
                  <Checkbox
                    id="preferred"
                    checked={editingData.preferred}
                    onCheckedChange={(checked) =>
                      setEditingData({ ...editingData, preferred: checked as boolean })
                    }
                  />
                ) : (
                  <Checkbox id="preferred" checked={preferred} disabled />
                )}
                <Label htmlFor="preferred" className="text-sm font-medium">
                  Preferred Carrier
                </Label>
              </div>
              {preferred && (
                <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-200">
                  <Star className="h-3 w-3 mr-1" />
                  Preferred
                </Badge>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {isEditing ? (
                  <Checkbox
                    id="verified"
                    checked={editingData.verified}
                    onCheckedChange={(checked) =>
                      setEditingData({ ...editingData, verified: checked as boolean })
                    }
                  />
                ) : (
                  <Checkbox id="verified" checked={verified} disabled />
                )}
                <Label htmlFor="verified" className="text-sm font-medium">
                  Verified Carrier
                </Label>
              </div>
              {verified && (
                <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Verified
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Timeline */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Timeline</Label>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Joined:</span>
              <span className="font-medium">
                {new Date(joinedDate).toLocaleDateString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Last Active:</span>
              <span className="font-medium">
                {new Date(lastActive).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        {/* Status Notes */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Status Notes</Label>
          {isEditing ? (
            <Textarea
              value={editingData.notes}
              onChange={(e) =>
                setEditingData({ ...editingData, notes: e.target.value })
              }
              placeholder="Add notes about carrier status, restrictions, or special considerations..."
              rows={3}
              className="text-sm"
            />
          ) : (
            <div className="text-sm text-gray-600 bg-gray-50 rounded-md p-3 min-h-[60px]">
              {notes || "No status notes available"}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        {!isEditing && currentStatus === "active" && (
          <div className="pt-2 border-t">
            <Label className="text-sm font-medium mb-2 block">Quick Actions</Label>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="text-xs">
                Suspend Carrier
              </Button>
              <Button variant="outline" size="sm" className="text-xs">
                Request Documents
              </Button>
              <Button variant="outline" size="sm" className="text-xs">
                Send Notice
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}