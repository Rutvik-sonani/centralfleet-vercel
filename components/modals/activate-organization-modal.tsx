"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { CheckCircle, Users, Shield, AlertCircle } from "lucide-react"

interface ActivateOrganizationModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  customerName: string
  userCount: number
  loading?: boolean
}

export default function ActivateOrganizationModal({
  isOpen,
  onClose,
  onConfirm,
  customerName,
  userCount,
  loading = false
}: ActivateOrganizationModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-600">
            <CheckCircle className="h-5 w-5" />
            Activate Organization
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Success message */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-green-800 mb-1">Ready to restore access</h4>
                <p className="text-sm text-green-700">
                  Activating this organization will restore portal access for all users and allow them to log in again.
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
              <span className="font-medium">Users to activate:</span>
              <span className="text-gray-700">{userCount} user{userCount !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Impact description */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              <strong>What will happen:</strong>
            </p>
            <ul className="text-sm text-blue-700 mt-2 space-y-1">
              <li>• All users will regain portal access</li>
              <li>• Users can log in with their existing credentials</li>
              <li>• All organization features will be restored</li>
              <li>• Users will receive access immediately</li>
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
              onClick={onConfirm}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Activating...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Activate Organization
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
