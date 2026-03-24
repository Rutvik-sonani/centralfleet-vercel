"use client"

import { Card, CardContent } from "./card"
import { Button } from "./button"
import { Badge } from "./badge"
import { MapPin, Edit, Trash2, Star, User, Phone } from "lucide-react"
import { Address } from "./address-modal"

interface AddressCardProps {
  address: Address
  onEdit: (address: Address) => void
  onDelete: (addressId: string) => void
  onSetMain: (addressId: string) => void
  isEditing: boolean
}

export default function AddressCard({ 
  address, 
  onEdit, 
  onDelete, 
  onSetMain, 
  isEditing 
}: AddressCardProps) {
  const resolvedFullAddress =
    (address.placeDetails as any)?.formatted_address?.trim() ||
    address.address

  return (
    <div className="group">
      <Card className="relative hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <h4 className="font-medium text-gray-900">{address.name}</h4>
              {address.isMain && (
                <Badge variant="default" className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                  <Star className="h-3 w-3 mr-1" />
                  Main
                </Badge>
              )}
            </div>
            
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-gray-500 mt-0.5 flex-shrink-0" />
              <p
                className="text-sm text-gray-600 leading-relaxed whitespace-normal break-words"
                title={resolvedFullAddress}
              >
                {resolvedFullAddress}
              </p>
            </div>

            {/* Contact Information */}
            {(address.contactPerson || address.contactPhone) && (
              <div className="mt-3 pt-2 border-t border-gray-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {address.contactPerson && (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center w-5 h-5 bg-blue-50 rounded-full flex-shrink-0">
                        <User className="h-3 w-3 text-blue-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-900 truncate">{address.contactPerson}</p>
                        <p className="text-xs text-gray-500">Contact Person</p>
                      </div>
                    </div>
                  )}
                  {address.contactPhone && (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center justify-center w-5 h-5 bg-green-50 rounded-full flex-shrink-0">
                        <Phone className="h-3 w-3 text-green-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-900 truncate">{address.contactPhone}</p>
                        <p className="text-xs text-gray-500">Phone Number</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {isEditing && (
            <div className="flex gap-1 ml-4 opacity-0 group-hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
              {!address.isMain && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onSetMain(address.id)}
                  title="Set as main address"
                  className="h-8 w-8 p-0"
                >
                  <Star className="h-4 w-4" />
                </Button>
              )}
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(address)}
                title="Edit address"
                className="h-8 w-8 p-0"
              >
                <Edit className="h-4 w-4" />
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDelete(address.id)}
                title="Delete address"
                className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}