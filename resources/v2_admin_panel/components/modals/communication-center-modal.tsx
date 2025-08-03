"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MessageCircle, Phone, Mail, Send, User, X, Filter, Search, Eye, Archive } from "lucide-react"

interface CommunicationCenterModalProps {
  isOpen: boolean
  onClose: () => void
  orderOrQuoteId: string
  entityType: "order" | "quote"
  customer: any
  carrier?: any
}

interface CommunicationItem {
  id: string
  type: "email" | "sms" | "call" | "internal_note"
  direction: "inbound" | "outbound"
  from: string
  to: string
  subject?: string
  content: string
  timestamp: string
  status: "sent" | "delivered" | "read" | "failed"
  attachments?: string[]
  isInternal: boolean
  author?: string
  priority: "low" | "normal" | "high" | "urgent"
}

// Sample communication history
const sampleCommunications: CommunicationItem[] = [
  {
    id: "comm-001",
    type: "email",
    direction: "outbound",
    from: "maria@centralfleet.ca",
    to: "john@premiumauto.com",
    subject: "Order Update - CF-2025-001236",
    content:
      "Hi John,\n\nYour order CF-2025-001236 has been dispatched to Elite Vehicle Logistics. The pickup is scheduled for March 24, 2025.\n\nCarrier Contact: (647) 555-0505\n\nWe'll keep you updated on the progress.\n\nBest regards,\nMaria Rodriguez",
    timestamp: "March 20, 2025 at 2:30 PM",
    status: "read",
    isInternal: false,
    priority: "normal",
  },
  {
    id: "comm-002",
    type: "call",
    direction: "inbound",
    from: "john@premiumauto.com",
    to: "maria@centralfleet.ca",
    content:
      "Customer called to confirm pickup location and ask about delivery timeline. Confirmed address and provided ETA.",
    timestamp: "March 20, 2025 at 10:15 AM",
    status: "delivered",
    isInternal: false,
    priority: "normal",
  },
  {
    id: "comm-003",
    type: "internal_note",
    direction: "outbound",
    from: "maria@centralfleet.ca",
    to: "internal",
    content:
      "Customer requested expedited pickup. Carrier confirmed availability and agreed to prioritize this shipment.",
    timestamp: "March 19, 2025 at 4:45 PM",
    status: "delivered",
    isInternal: true,
    author: "Maria Rodriguez",
    priority: "high",
  },
  {
    id: "comm-004",
    type: "email",
    direction: "outbound",
    from: "maria@centralfleet.ca",
    to: "dispatch@elitevehicle.com",
    subject: "New Assignment - CF-2025-001236",
    content:
      "New vehicle transport assignment:\n\nOrder: CF-2025-001236\nVehicle: 2023 Ford F-150\nRoute: Halifax, NS → Toronto, ON\nPickup Date: March 24, 2025\n\nCustomer requests expedited pickup. Please confirm receipt and provide driver contact.",
    timestamp: "March 19, 2025 at 11:30 AM",
    status: "delivered",
    isInternal: false,
    priority: "high",
  },
  {
    id: "comm-005",
    type: "sms",
    direction: "outbound",
    from: "Central Fleet",
    to: "(416) 555-0123",
    content:
      "Your vehicle pickup is confirmed for tomorrow at 10 AM. Driver will call 30 minutes before arrival. Track: cf.ca/track/CF2025001236",
    timestamp: "March 18, 2025 at 6:00 PM",
    status: "delivered",
    isInternal: false,
    priority: "normal",
  },
]

const communicationTemplates = {
  email: [
    { id: "status_update", name: "Status Update", subject: "Order Update - [ORDER_ID]" },
    { id: "pickup_scheduled", name: "Pickup Scheduled", subject: "Pickup Scheduled - [ORDER_ID]" },
    { id: "in_transit", name: "In Transit", subject: "Your Vehicle is In Transit - [ORDER_ID]" },
    { id: "delivered", name: "Delivered", subject: "Vehicle Delivered - [ORDER_ID]" },
    { id: "delay_notice", name: "Delay Notice", subject: "Delivery Update - [ORDER_ID]" },
  ],
  sms: [
    { id: "pickup_reminder", name: "Pickup Reminder" },
    { id: "status_update", name: "Status Update" },
    { id: "delivery_confirmation", name: "Delivery Confirmation" },
  ],
  call: [
    { id: "follow_up", name: "Follow-up Call" },
    { id: "issue_resolution", name: "Issue Resolution" },
    { id: "status_check", name: "Status Check" },
  ],
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "sent":
      return "bg-blue-100 text-blue-800"
    case "delivered":
      return "bg-green-100 text-green-800"
    case "read":
      return "bg-purple-100 text-purple-800"
    case "failed":
      return "bg-red-100 text-red-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "urgent":
      return "bg-red-100 text-red-800"
    case "high":
      return "bg-orange-100 text-orange-800"
    case "normal":
      return "bg-gray-100 text-gray-800"
    case "low":
      return "bg-blue-100 text-blue-800"
    default:
      return "bg-gray-100 text-gray-800"
  }
}

const getTypeIcon = (type: string) => {
  switch (type) {
    case "email":
      return <Mail className="h-4 w-4" />
    case "sms":
      return <MessageCircle className="h-4 w-4" />
    case "call":
      return <Phone className="h-4 w-4" />
    case "internal_note":
      return <User className="h-4 w-4" />
    default:
      return <MessageCircle className="h-4 w-4" />
  }
}

export default function CommunicationCenterModal({
  isOpen,
  onClose,
  orderOrQuoteId,
  entityType,
  customer,
  carrier,
}: CommunicationCenterModalProps) {
  const [activeTab, setActiveTab] = useState("history")
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState("all")
  const [filterDirection, setFilterDirection] = useState("all")
  const [showInternal, setShowInternal] = useState(true)

  // New communication form states
  const [newCommType, setNewCommType] = useState("email")
  const [newCommTo, setNewCommTo] = useState(customer?.email || "")
  const [newCommSubject, setNewCommSubject] = useState("")
  const [newCommContent, setNewCommContent] = useState("")
  const [newCommPriority, setNewCommPriority] = useState("normal")
  const [selectedTemplate, setSelectedTemplate] = useState("")
  const [scheduleFor, setScheduleFor] = useState("")

  const filteredCommunications = sampleCommunications.filter((comm) => {
    const matchesSearch =
      comm.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      comm.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      comm.from.toLowerCase().includes(searchTerm.toLowerCase()) ||
      comm.to.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesType = filterType === "all" || comm.type === filterType
    const matchesDirection = filterDirection === "all" || comm.direction === filterDirection
    const matchesInternal = showInternal || !comm.isInternal

    return matchesSearch && matchesType && matchesDirection && matchesInternal
  })

  const handleTemplateSelect = (templateId: string) => {
    const templates = communicationTemplates[newCommType as keyof typeof communicationTemplates]
    const template = templates.find((t) => t.id === templateId)

    if (template) {
      if (newCommType === "email" && "subject" in template) {
        setNewCommSubject(template.subject.replace("[ORDER_ID]", orderOrQuoteId))
      }

      // Set template content based on type
      const templateContent = getTemplateContent(templateId, newCommType)
      setNewCommContent(templateContent)
    }
  }

  const getTemplateContent = (templateId: string, type: string) => {
    const templates: Record<string, string> = {
      status_update: `Hi ${customer?.contact || "there"},\n\nYour ${entityType} ${orderOrQuoteId} has been updated.\n\nCurrent Status: [STATUS]\nEstimated Pickup: [PICKUP_DATE]\nCarrier: [CARRIER_NAME]\n\nWe'll keep you updated on any changes.\n\nBest regards,\n[YOUR_NAME]\nCentral Fleet Transport`,
      pickup_scheduled: `Hi ${customer?.contact || "there"},\n\nGreat news! Your vehicle pickup has been scheduled.\n\n${entityType.charAt(0).toUpperCase() + entityType.slice(1)}: ${orderOrQuoteId}\nPickup Date: [PICKUP_DATE]\nCarrier: [CARRIER_NAME]\n\nThe carrier will contact you 24 hours before pickup to confirm the exact time.\n\nBest regards,\n[YOUR_NAME]`,
      pickup_reminder: `Your vehicle pickup is scheduled for tomorrow. Driver will call 30 minutes before arrival. Track: cf.ca/track/${orderOrQuoteId.replace(/-/g, "")}`,
      follow_up: `Called customer to follow up on ${entityType} ${orderOrQuoteId}. [Add details about the conversation here.]`,
    }

    return templates[templateId] || ""
  }

  const handleSendCommunication = () => {
    const newComm: CommunicationItem = {
      id: `comm-${Date.now()}`,
      type: newCommType as "email" | "sms" | "call" | "internal_note",
      direction: "outbound",
      from: "admin@centralfleet.ca",
      to: newCommTo,
      subject: newCommType === "email" ? newCommSubject : undefined,
      content: newCommContent,
      timestamp: new Date().toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      status: "sent",
      isInternal: newCommType === "internal_note",
      priority: newCommPriority as "low" | "normal" | "high" | "urgent",
    }

    // In a real app, this would send the communication
    console.log("Sending communication:", newComm)

    // Reset form
    setNewCommContent("")
    setNewCommSubject("")
    setSelectedTemplate("")
    setActiveTab("history")
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold text-gray-900">Communication Center</DialogTitle>
              <p className="text-gray-600 mt-1">
                Manage all communications for {entityType} {orderOrQuoteId}
              </p>
            </div>
            <DialogClose className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-sm text-blue-600">Emails</p>
                  <p className="text-xl font-bold text-blue-900">
                    {sampleCommunications.filter((c) => c.type === "email").length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <Phone className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-sm text-green-600">Calls</p>
                  <p className="text-xl font-bold text-green-900">
                    {sampleCommunications.filter((c) => c.type === "call").length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-purple-600" />
                <div>
                  <p className="text-sm text-purple-600">Messages</p>
                  <p className="text-xl font-bold text-purple-900">
                    {sampleCommunications.filter((c) => c.type === "sms").length}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-orange-600" />
                <div>
                  <p className="text-sm text-orange-600">Notes</p>
                  <p className="text-xl font-bold text-orange-900">
                    {sampleCommunications.filter((c) => c.type === "internal_note").length}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="history">Communication History</TabsTrigger>
              <TabsTrigger value="compose">Compose New</TabsTrigger>
              <TabsTrigger value="templates">Templates</TabsTrigger>
            </TabsList>

            <TabsContent value="history" className="space-y-4">
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search communications..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <div className="flex gap-2">
                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="sms">SMS</SelectItem>
                      <SelectItem value="call">Call</SelectItem>
                      <SelectItem value="internal_note">Notes</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={filterDirection} onValueChange={setFilterDirection}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="inbound">Inbound</SelectItem>
                      <SelectItem value="outbound">Outbound</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowInternal(!showInternal)}
                    className={showInternal ? "bg-blue-50 border-blue-200" : "bg-transparent"}
                  >
                    <Filter className="h-4 w-4 mr-2" />
                    Internal
                  </Button>
                </div>
              </div>

              {/* Communications List */}
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {filteredCommunications.map((comm) => (
                  <div key={comm.id} className="border rounded-lg p-4 bg-white hover:bg-gray-50">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gray-100 rounded-lg">{getTypeIcon(comm.type)}</div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-gray-900">
                              {comm.type === "internal_note"
                                ? "Internal Note"
                                : comm.subject || `${comm.type.toUpperCase()} Communication`}
                            </h4>
                            <Badge className={getStatusColor(comm.status)}>{comm.status}</Badge>
                            {comm.priority !== "normal" && (
                              <Badge className={getPriorityColor(comm.priority)}>{comm.priority}</Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-600">
                            {comm.direction === "outbound" ? `To: ${comm.to}` : `From: ${comm.from}`} •{comm.timestamp}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Archive className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="ml-14">
                      <p className="text-sm text-gray-700 whitespace-pre-line">{comm.content}</p>
                      {comm.attachments && comm.attachments.length > 0 && (
                        <div className="mt-2 flex gap-2">
                          {comm.attachments.map((attachment, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              📎 {attachment}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {filteredCommunications.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <MessageCircle className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No communications found matching your criteria.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="compose" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="commType">Communication Type</Label>
                      <Select value={newCommType} onValueChange={setNewCommType}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="sms">SMS</SelectItem>
                          <SelectItem value="call">Call Log</SelectItem>
                          <SelectItem value="internal_note">Internal Note</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="commPriority">Priority</Label>
                      <Select value={newCommPriority} onValueChange={setNewCommPriority}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="normal">Normal</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="urgent">Urgent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {newCommType !== "internal_note" && (
                    <div>
                      <Label htmlFor="commTo">To</Label>
                      <Select value={newCommTo} onValueChange={setNewCommTo}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={customer?.email || ""}>
                            {customer?.contact} ({customer?.email})
                          </SelectItem>
                          {customer?.billingContacts?.map((contact: any, index: number) => (
                            <SelectItem key={index} value={contact.email}>
                              {contact.name} ({contact.email}) - {contact.role}
                            </SelectItem>
                          ))}
                          {carrier && (
                            <SelectItem value={carrier.contactEmail}>
                              {carrier.name} ({carrier.contactEmail})
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {newCommType === "email" && (
                    <div>
                      <Label htmlFor="commSubject">Subject</Label>
                      <Input
                        id="commSubject"
                        value={newCommSubject}
                        onChange={(e) => setNewCommSubject(e.target.value)}
                        placeholder="Email subject"
                      />
                    </div>
                  )}

                  <div>
                    <Label htmlFor="commContent">
                      {newCommType === "call"
                        ? "Call Notes"
                        : newCommType === "internal_note"
                          ? "Note Content"
                          : "Message"}
                    </Label>
                    <Textarea
                      id="commContent"
                      value={newCommContent}
                      onChange={(e) => setNewCommContent(e.target.value)}
                      placeholder={
                        newCommType === "call"
                          ? "Enter details about the call..."
                          : newCommType === "internal_note"
                            ? "Enter internal note..."
                            : "Type your message here..."
                      }
                      rows={8}
                    />
                  </div>

                  <div>
                    <Label htmlFor="scheduleFor">Schedule For (Optional)</Label>
                    <Input
                      id="scheduleFor"
                      type="datetime-local"
                      value={scheduleFor}
                      onChange={(e) => setScheduleFor(e.target.value)}
                    />
                    {scheduleFor && (
                      <p className="text-xs text-blue-600 mt-1">
                        Will be sent at {new Date(scheduleFor).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={handleSendCommunication}
                      disabled={!newCommContent.trim()}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      {scheduleFor ? "Schedule" : "Send"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setNewCommContent("")
                        setNewCommSubject("")
                        setSelectedTemplate("")
                      }}
                      className="bg-transparent"
                    >
                      Clear
                    </Button>
                  </div>
                </div>

                {/* Templates Panel */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-medium text-gray-900 mb-3">Quick Templates</h3>
                  <div className="space-y-2">
                    {communicationTemplates[newCommType as keyof typeof communicationTemplates]?.map((template) => (
                      <Button
                        key={template.id}
                        variant="outline"
                        size="sm"
                        onClick={() => handleTemplateSelect(template.id)}
                        className={`w-full justify-start text-left bg-transparent ${
                          selectedTemplate === template.id ? "bg-blue-50 border-blue-200" : ""
                        }`}
                      >
                        {template.name}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="templates" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(communicationTemplates).map(([type, templates]) => (
                  <div key={type} className="border rounded-lg p-4">
                    <h3 className="font-medium text-gray-900 mb-3 capitalize flex items-center gap-2">
                      {getTypeIcon(type)}
                      {type} Templates
                    </h3>
                    <div className="space-y-2">
                      {templates.map((template) => (
                        <div
                          key={template.id}
                          className="p-2 bg-gray-50 rounded border hover:bg-gray-100 cursor-pointer"
                          onClick={() => {
                            setNewCommType(type)
                            handleTemplateSelect(template.id)
                            setActiveTab("compose")
                          }}
                        >
                          <p className="text-sm font-medium">{template.name}</p>
                          {"subject" in template && <p className="text-xs text-gray-600 mt-1">{template.subject}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  )
}
