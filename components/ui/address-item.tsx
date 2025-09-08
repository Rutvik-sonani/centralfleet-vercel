import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MapPin, Edit, Trash2 } from "lucide-react"

interface SavedAddress {
  id: string
  label: string
  address: string
  isMain?: boolean
  contactPerson?: string | null
  contactPhone?: string | null
  userId?: string
  userName?: string
}

interface AddressItemProps {
  address: SavedAddress
  onEdit: (address: SavedAddress) => void
  onDelete: (address: SavedAddress) => void
}

export function AddressItem({ address, onEdit, onDelete }: AddressItemProps) {
  return (
    <div className="flex items-center justify-between p-3 border rounded-lg">
      <div className="flex items-center space-x-3">
        <MapPin className="h-4 w-4 text-gray-500" />
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="font-medium text-sm">{address.label}</span>
            {address.isMain && (
              <Badge variant="secondary" className="text-xs">
                Primary
              </Badge>
            )}
            {address.userName && (
              <Badge variant="outline" className="text-xs text-gray-600">
                {address.userName}
              </Badge>
            )}
          </div>
          <p className="text-sm text-gray-600 mb-1">{address.address}</p>
          {(address.contactPerson || address.contactPhone) && (
            <div className="text-xs text-gray-500 space-y-0.5">
              {address.contactPerson && (
                <p>Contact: {address.contactPerson}</p>
              )}
              {address.contactPhone && (
                <p>Phone: {address.contactPhone}</p>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center space-x-1">
        <Button variant="ghost" size="sm" onClick={() => onEdit(address)}>
          <Edit className="h-3 w-3" />
        </Button>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => onDelete(address)}
          className="text-red-600 hover:text-red-700"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
    </div>
  )
}