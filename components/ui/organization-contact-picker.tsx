"use client"

import { useState, useEffect, useRef } from "react"
import { Building2, ChevronDown, Loader2, Mail, Phone, Search, User } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export interface OrganizationOption {
  organization_id: number
  organization_name: string
  primary_contact_name: string
  primary_contact_email: string
}

export interface ContactOption {
  userId: number
  name: string
  email: string
  phone: string
  role: string
  isPrimary: boolean
}

export interface OrganizationContactSelection {
  userId: number | null
  organizationId: number | null
  contact: ContactOption | null
  organization: OrganizationOption | null
}

interface OrganizationContactPickerProps {
  selectedContactUserId: number | null
  onContactUserIdChange: (userId: number | null) => void
  onSelectionChange?: (selection: OrganizationContactSelection) => void
  initialOrganizationId?: number
  disabled?: boolean
  error?: string
}

function parseContactUserId(contactId: string): number | null {
  if (contactId.startsWith("customer-")) {
    const id = parseInt(contactId.replace("customer-", ""), 10)
    return Number.isNaN(id) ? null : id
  }
  const id = parseInt(contactId, 10)
  return Number.isNaN(id) ? null : id
}

export default function OrganizationContactPicker({
  selectedContactUserId,
  onContactUserIdChange,
  onSelectionChange,
  initialOrganizationId,
  disabled = false,
  error,
}: OrganizationContactPickerProps) {
  const [isOrgOpen, setIsOrgOpen] = useState(false)
  const [orgSearchTerm, setOrgSearchTerm] = useState("")
  const [organizations, setOrganizations] = useState<OrganizationOption[]>([])
  const [loadingOrgs, setLoadingOrgs] = useState(false)
  const [selectedOrganization, setSelectedOrganization] = useState<OrganizationOption | null>(null)
  const [contacts, setContacts] = useState<ContactOption[]>([])
  const [loadingContacts, setLoadingContacts] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const didHydrateInitialOrg = useRef(false)
  const onContactUserIdChangeRef = useRef(onContactUserIdChange)
  const onSelectionChangeRef = useRef(onSelectionChange)

  onContactUserIdChangeRef.current = onContactUserIdChange
  onSelectionChangeRef.current = onSelectionChange

  const emitSelection = (
    organization: OrganizationOption | null,
    contact: ContactOption | null
  ) => {
    const userId = contact?.userId ?? null
    onContactUserIdChangeRef.current(userId)
    onSelectionChangeRef.current?.({
      userId,
      organizationId: organization?.organization_id ?? null,
      contact,
      organization,
    })
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      if (orgSearchTerm.length >= 2 || orgSearchTerm.length === 0) {
        fetchOrganizations()
      } else {
        setOrganizations([])
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [orgSearchTerm])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOrgOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const fetchOrganizations = async () => {
    if (disabled) return

    setLoadingOrgs(true)
    try {
      const params = new URLSearchParams({
        search: orgSearchTerm,
        limit: "10",
        offset: "0",
      })
      const response = await fetch(`/api/admin/customers?${params}`)
      const data = await response.json()

      if (data.success) {
        const mapped: OrganizationOption[] = (data.customers || [])
          .filter((customer: any) => customer.organization_id)
          .map((customer: any) => ({
            organization_id: customer.organization_id,
            organization_name: customer.organization_name || customer.company || "Unnamed organization",
            primary_contact_name: `${customer.first_name || ""} ${customer.last_name || ""}`.trim(),
            primary_contact_email: customer.email || "",
          }))
        setOrganizations(mapped)
      } else {
        setOrganizations([])
      }
    } catch (error) {
      console.error("Error fetching organizations:", error)
      setOrganizations([])
    } finally {
      setLoadingOrgs(false)
    }
  }

  const loadContactsForOrganization = async (organization: OrganizationOption) => {
    setLoadingContacts(true)
    setContacts([])
    emitSelection(organization, null)

    try {
      const response = await fetch(
        `/api/admin/customers/${organization.organization_id}?scope=organization`
      )
      const data = await response.json()

      if (!data.success || !data.customer?.contacts) {
        setContacts([])
        return
      }

      const mappedContacts: ContactOption[] = (data.customer.contacts || [])
        .map((contact: any) => {
          const userId = parseContactUserId(String(contact.id))
          if (!userId) return null
          return {
            userId,
            name: contact.name || "Unknown",
            email: contact.email || "",
            phone: contact.phone || "",
            role: contact.role || "MEMBER",
            isPrimary: Boolean(contact.isPrimary),
          }
        })
        .filter((contact: ContactOption | null): contact is ContactOption => contact !== null)

      setContacts(mappedContacts)

      const primaryContact =
        mappedContacts.find((contact) => contact.isPrimary) || mappedContacts[0] || null
      if (primaryContact) {
        emitSelection(organization, primaryContact)
      }
    } catch (error) {
      console.error("Error fetching organization contacts:", error)
      setContacts([])
    } finally {
      setLoadingContacts(false)
    }
  }

  useEffect(() => {
    if (!initialOrganizationId || didHydrateInitialOrg.current || disabled) return
    didHydrateInitialOrg.current = true

    const hydrateInitialOrganization = async () => {
      try {
        const response = await fetch(
          `/api/admin/customers/${initialOrganizationId}?scope=organization`
        )
        const data = await response.json()
        if (!data.success || !data.customer?.organization_id) return

        const organization: OrganizationOption = {
          organization_id: data.customer.organization_id,
          organization_name:
            data.customer.organization_name || data.customer.name || "Unnamed organization",
          primary_contact_name: data.customer.contactPerson || "",
          primary_contact_email: data.customer.email || "",
        }
        setSelectedOrganization(organization)
        await loadContactsForOrganization(organization)
      } catch (error) {
        console.error("Error loading initial organization:", error)
      }
    }

    void hydrateInitialOrganization()
  }, [initialOrganizationId, disabled])

  const handleOrganizationSelect = (organization: OrganizationOption) => {
    setSelectedOrganization(organization)
    setIsOrgOpen(false)
    setOrgSearchTerm("")
    loadContactsForOrganization(organization)
  }

  const handleOrgInputFocus = () => {
    setIsOrgOpen(true)
    if (organizations.length === 0 && orgSearchTerm.length === 0) {
      fetchOrganizations()
    }
  }

  const selectedContact = contacts.find((contact) => contact.userId === selectedContactUserId)

  return (
    <div className="space-y-4">
      <div className="relative" ref={dropdownRef}>
        <Label className="mb-2 block">Organization</Label>
        <Button
          type="button"
          variant="outline"
          className={`w-full justify-between h-10 px-3 py-2 text-left ${disabled ? "opacity-50 cursor-not-allowed" : ""} ${error ? "border-red-500" : ""}`}
          onClick={() => !disabled && setIsOrgOpen(!isOrgOpen)}
          disabled={disabled}
        >
          <span className={`truncate ${selectedOrganization ? "text-gray-900" : "text-gray-500"}`}>
            {selectedOrganization
              ? selectedOrganization.organization_name
              : "Search and select organization..."}
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${isOrgOpen ? "rotate-180" : ""}`} />
        </Button>
        {error && <p className="text-red-500 text-xs mt-1">{error}</p>}

        {isOrgOpen && !disabled && (
          <Card className="absolute z-50 w-full mt-1 max-h-80 overflow-hidden shadow-lg border">
            <CardContent className="p-0">
              <div className="p-3 border-b">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by organization or contact..."
                    value={orgSearchTerm}
                    onChange={(e) => setOrgSearchTerm(e.target.value)}
                    onFocus={handleOrgInputFocus}
                    className="pl-8 text-sm"
                    autoFocus
                  />
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto">
                {loadingOrgs ? (
                  <div className="flex items-center justify-center p-4">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    <span className="text-sm text-gray-500">Searching organizations...</span>
                  </div>
                ) : organizations.length > 0 ? (
                  organizations.map((organization) => (
                    <div
                      key={organization.organization_id}
                      className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                      onClick={() => handleOrganizationSelect(organization)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <Building2 className="h-4 w-4 text-gray-400 flex-shrink-0" />
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {organization.organization_name}
                            </p>
                          </div>
                          {organization.primary_contact_name && (
                            <div className="flex items-center space-x-2">
                              <User className="h-3 w-3 text-gray-400" />
                              <p className="text-xs text-gray-600 truncate">
                                {organization.primary_contact_name}
                              </p>
                            </div>
                          )}
                          {organization.primary_contact_email && (
                            <div className="flex items-center space-x-2">
                              <Mail className="h-3 w-3 text-gray-400" />
                              <p className="text-xs text-gray-600 truncate">
                                {organization.primary_contact_email}
                              </p>
                            </div>
                          )}
                        </div>
                        <Badge variant="outline" className="text-xs flex-shrink-0">
                          Org #{organization.organization_id}
                        </Badge>
                      </div>
                    </div>
                  ))
                ) : orgSearchTerm.length >= 2 ? (
                  <div className="p-4 text-center">
                    <p className="text-sm text-gray-500">No organizations found matching &quot;{orgSearchTerm}&quot;</p>
                  </div>
                ) : orgSearchTerm.length > 0 ? (
                  <div className="p-4 text-center">
                    <p className="text-sm text-gray-500">Type at least 2 characters to search</p>
                  </div>
                ) : (
                  <div className="p-4 text-center">
                    <p className="text-sm text-gray-500">Start typing to search organizations...</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {selectedOrganization && (
        <div>
          <Label className="mb-2 block">Contact</Label>
          {loadingContacts ? (
            <div className="flex items-center text-sm text-gray-500 py-2">
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Loading contacts...
            </div>
          ) : contacts.length > 0 ? (
            <>
              <Select
                value={selectedContactUserId ? String(selectedContactUserId) : undefined}
                onValueChange={(value) => {
                  const userId = parseInt(value, 10)
                  const contact = contacts.find((item) => item.userId === userId) || null
                  emitSelection(selectedOrganization, contact)
                }}
                disabled={disabled}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select contact" />
                </SelectTrigger>
                <SelectContent>
                  {contacts.map((contact) => (
                    <SelectItem key={contact.userId} value={String(contact.userId)}>
                      {contact.name}
                      {contact.isPrimary ? " (Primary)" : ""} — {contact.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedContact && (
                <div className="mt-2 rounded-md border bg-gray-50 p-3 text-sm space-y-1">
                  <p className="font-medium text-gray-900">{selectedContact.name}</p>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Mail className="h-3 w-3" />
                    <span>{selectedContact.email}</span>
                  </div>
                  {selectedContact.phone && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <Phone className="h-3 w-3" />
                      <span>{selectedContact.phone}</span>
                    </div>
                  )}
                  <Badge variant="secondary" className="text-xs">
                    {selectedContact.isPrimary ? "Primary contact" : selectedContact.role}
                  </Badge>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-500">No contacts found for this organization.</p>
          )}
        </div>
      )}
    </div>
  )
}
