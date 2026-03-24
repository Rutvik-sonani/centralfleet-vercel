"use client"

import { useState, useEffect, useRef } from "react"
import { ChevronDown, Search, User, Building2, Phone, Mail, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface User {
  id: number
  email: string
  name: string
  phone: string
  company_name: string
  role: string
  quotes_count: number
  orders_count: number
}

interface CustomerApiItem {
  id: number
  first_name: string
  last_name: string
  email: string
  phone?: string
  company?: string
  total_quotes?: number
  total_orders?: number
}

interface UserSearchDropdownProps {
  onUserSelect: (user: User) => void
  selectedUser?: User | null
  placeholder?: string
  disabled?: boolean
  error?: string
}

export default function UserSearchDropdown({
  onUserSelect,
  selectedUser,
  placeholder = "Search and select user...",
  disabled = false,
  error
}: UserSearchDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm.length >= 2 || searchTerm.length === 0) {
        fetchUsers()
      } else {
        setUsers([])
        setTotal(0)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchTerm])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const fetchUsers = async () => {
    if (disabled) return
    
    setLoading(true)
    try {
      const params = new URLSearchParams({
        search: searchTerm,
        limit: '10',
        offset: '0'
      })

      // Use org-level customer list (same source as Customers page)
      const response = await fetch(`/api/admin/customers?${params}`)
      const data = await response.json()

      if (data.success) {
        const mappedUsers: User[] = ((data.customers || []) as CustomerApiItem[]).map((customer) => ({
          id: customer.id,
          email: customer.email,
          name: `${customer.first_name || ''} ${customer.last_name || ''}`.trim(),
          phone: customer.phone || '',
          company_name: customer.company || '',
          role: 'CUSTOMER',
          quotes_count: customer.total_quotes || 0,
          orders_count: customer.total_orders || 0,
        }))
        setUsers(mappedUsers)
        setTotal(data.total || mappedUsers.length)
      } else {
        console.error('Failed to fetch users:', data.error)
        setUsers([])
        setTotal(0)
      }
    } catch (error) {
      console.error('Error fetching users:', error)
      setUsers([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }

  const handleUserSelect = (user: User) => {
    onUserSelect(user)
    setIsOpen(false)
    setSearchTerm("")
  }

  const handleInputFocus = () => {
    setIsOpen(true)
    if (users.length === 0 && searchTerm.length === 0) {
      fetchUsers()
    }
  }

  const displayValue = selectedUser 
    ? `${selectedUser.company_name || 'No company'} ${selectedUser.name || selectedUser.email ? `(${selectedUser.name || selectedUser.email})` : ''}`
    : ""

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <Button
          type="button"
          variant="outline"
          className={`w-full justify-between h-10 px-3 py-2 text-left ${
            error ? 'border-red-500' : ''
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
        >
          <span className={`truncate ${selectedUser ? 'text-gray-900' : 'text-gray-500'}`}>
            {selectedUser ? displayValue : placeholder}
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </Button>
        
        {error && (
          <p className="text-red-500 text-xs mt-1">{error}</p>
        )}
      </div>

      {isOpen && !disabled && (
        <Card className="absolute z-50 w-full mt-1 max-h-80 overflow-hidden shadow-lg border">
          <CardContent className="p-0">
            {/* Search Input */}
            <div className="p-3 border-b">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by name, email, or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={handleInputFocus}
                  className="pl-8 text-sm"
                  autoFocus
                />
              </div>
            </div>

            {/* Results */}
            <div className="max-h-60 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center p-4">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span className="text-sm text-gray-500">Searching users...</span>
                </div>
              ) : users.length > 0 ? (
                <>
                  {users.map((user) => (
                    <div
                      key={user.id}
                      className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                      onClick={() => handleUserSelect(user)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <Building2 className="h-4 w-4 text-gray-400 flex-shrink-0" />
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {user.company_name || 'No company name'}
                            </p>
                            <Badge variant="secondary" className="text-xs">
                              ID: {user.id}
                            </Badge>
                          </div>
                          
                          <div className="space-y-1">
                            {user.name && (
                              <div className="flex items-center space-x-2">
                                <User className="h-3 w-3 text-gray-400" />
                                <p className="text-xs text-gray-600 truncate">{user.name}</p>
                              </div>
                            )}
                            <div className="flex items-center space-x-2">
                              <Mail className="h-3 w-3 text-gray-400" />
                              <p className="text-xs text-gray-600 truncate">{user.email}</p>
                            </div>
                            
                            {user.phone && (
                              <div className="flex items-center space-x-2">
                                <Phone className="h-3 w-3 text-gray-400" />
                                <p className="text-xs text-gray-600">{user.phone}</p>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex flex-col items-end space-y-1 ml-2">
                          <div className="flex space-x-1">
                            <Badge variant="outline" className="text-xs">
                              {user.quotes_count} quotes
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {user.orders_count} orders
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {total > users.length && (
                    <div className="p-3 text-center border-t">
                      <p className="text-xs text-gray-500">
                        Showing {users.length} of {total} users. Refine your search for more specific results.
                      </p>
                    </div>
                  )}
                </>
              ) : searchTerm.length >= 2 ? (
                <div className="p-4 text-center">
                  <p className="text-sm text-gray-500">No users found matching "{searchTerm}"</p>
                </div>
              ) : searchTerm.length > 0 && searchTerm.length < 2 ? (
                <div className="p-4 text-center">
                  <p className="text-sm text-gray-500">Type at least 2 characters to search</p>
                </div>
              ) : (
                <div className="p-4 text-center">
                  <p className="text-sm text-gray-500">Start typing to search users...</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}