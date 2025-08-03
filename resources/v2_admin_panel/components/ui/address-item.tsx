"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Edit, Trash2, Star } from "lucide-react"

interface SavedAddress {
  id: string
  label: string
  address: string
  isMain?: boolean
}

interface AddressItemProps {
  address: SavedAddress
  onEdit: (address: SavedAddress) => void
  onDelete: (address: SavedAddress) => void
}

export function AddressItem({ address, onEdit, onDelete }: AddressItemProps) {
  const [isHovered, setIsHovered] = useState(false)

  const handleDelete = () => {
    if (address.isMain) {
      if (confirm("This is your main location. Are you sure you want to delete it?")) {
        onDelete(address)
      }
    } else {
      if (confirm(`Delete "${address.label}"?`)) {
        onDelete(address)
      }
    }
  }

  return (
    <div
      className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center space-x-3 flex-1">
        <MapPin className="h-4 w-4 text-gray-400" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-1">
            <p className="font-medium text-gray-900 truncate">{address.label}</p>
            {address.isMain && (
              <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-800">
                <Star className="h-3 w-3 mr-1" />
                Main
              </Badge>
            )}
          </div>
          <p className="text-sm text-gray-600 truncate">{address.address}</p>
        </div>
      </div>

      {isHovered && (
        <div className="flex items-center space-x-1 ml-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(address)}
            className="h-8 w-8 p-0 hover:bg-blue-100 hover:text-blue-600"
          >
            <Edit className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            className="h-8 w-8 p-0 hover:bg-red-100 hover:text-red-600"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      )}
    </div>
  )
}
