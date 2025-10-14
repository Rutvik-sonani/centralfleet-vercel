"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { AlertTriangle, Users, Shield, AlertCircle } from "lucide-react"

interface SuspendOrganizationModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  customerName: string
  userCount: number
  loading?: boolean
}

export default function SuspendOrganizationModal({
  isOpen,
  onClose,
  onConfirm,
  customerName,
  userCount,
  loading = false
}: SuspendOrganizationModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <AlertTriangle className="h-5 w-5" />
            Suspend Organization
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Warning message */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-red-800 mb-1">Warning: This action cannot be undone</h4>
                <p className="text-sm text-red-700">
                  Suspending an organization will immediately deactivate all users and prevent them from accessing the portal.
                </p>
              </div>
            </div>
          </div>

          {/* Organization details */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <Shield className="h-4 w-4 text-gray-500" />
              <span className="font-medium">Organization:</span>
              <span className="text-gray-700">{customerName}</span>
            </div>
            
            <div className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-gray-500" />
              <span className="font-medium">Users affected:</span>
              <span className="text-gray-700">{userCount} user{userCount !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Impact description */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-sm text-yellow-800">
              <strong>What will happen:</strong>
            </p>
            <ul className="text-sm text-yellow-700 mt-2 space-y-1">
              <li>• All users will be logged out immediately</li>
              <li>• Portal access will be suspended for all users</li>
              <li>• Users cannot log in until organization is reactivated</li>
              <li>• All active sessions will be terminated</li>
            </ul>
          </div>

          {/* Action buttons */}
          <div className="flex justify-end gap-3 pt-2">
            <Button 
              variant="outline" 
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={onConfirm}
              disabled={loading}
              className="bg-red-600 hover:bg-red-700"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Suspending...
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Suspend Organization
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
