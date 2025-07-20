"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { User, Phone, Mail } from "lucide-react"

interface MessageContactModalProps {
  isOpen: boolean
  onClose: () => void
  contact: any
  onSend: (message: any) => void
}

export default function MessageContactModal({ isOpen, onClose, contact, onSend }: MessageContactModalProps) {
  const [messageData, setMessageData] = useState({
    method: "email",
    subject: "",
    message: "",
    priority: "normal",
  })

  const handleInputChange = (field: string, value: string) => {
    setMessageData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSend = () => {
    if (messageData.message.trim()) {
      onSend({
        ...messageData,
        contact: contact,
        timestamp: new Date().toISOString(),
      })
      setMessageData({
        method: "email",
        subject: "",
        message: "",
        priority: "normal",
      })
    }
  }

  if (!contact) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Send Message</DialogTitle>
          <DialogDescription>Send a message to this contact person.</DialogDescription>
        </DialogHeader>

        {/* Contact Info */}
        <div className="bg-gray-50 rounded-lg p-4 mb-4">
          <div className="flex items-center space-x-3 mb-2">
            <User className="h-4 w-4 text-gray-500" />
            <span className="font-medium">{contact.name}</span>
            {contact.role && (
              <Badge variant="outline" className="text-xs">
                {contact.role}
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
            <div className="flex items-center space-x-2">
              <Phone className="h-3 w-3" />
              <span>{contact.phone}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Mail className="h-3 w-3" />
              <span>{contact.email}</span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="method">Communication Method</Label>
              <Select value={messageData.method} onValueChange={(value) => handleInputChange("method", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="sms">SMS/Text</SelectItem>
                  <SelectItem value="call">Phone Call</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="priority">Priority</Label>
              <Select value={messageData.priority} onValueChange={(value) => handleInputChange("priority", value)}>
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

          {messageData.method === "email" && (
            <div>
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={messageData.subject}
                onChange={(e) => handleInputChange("subject", e.target.value)}
                placeholder="Enter email subject"
              />
            </div>
          )}

          <div>
            <Label htmlFor="message">
              {messageData.method === "email"
                ? "Message"
                : messageData.method === "sms"
                  ? "Text Message"
                  : "Call Notes"}
            </Label>
            <Textarea
              id="message"
              value={messageData.message}
              onChange={(e) => handleInputChange("message", e.target.value)}
              placeholder={
                messageData.method === "email"
                  ? "Type your email message here..."
                  : messageData.method === "sms"
                    ? "Type your text message here..."
                    : "Enter notes about the call..."
              }
              rows={6}
            />
          </div>

          {messageData.method === "call" && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-800">
                <strong>Phone:</strong> {contact.phone}
              </p>
              <p className="text-xs text-blue-600 mt-1">
                Use the notes field above to record call details and outcomes.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSend} disabled={!messageData.message.trim()}>
            {messageData.method === "email" ? "Send Email" : messageData.method === "sms" ? "Send Text" : "Log Call"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
