import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MessageSquare, Send, Loader2 } from "lucide-react"

interface Contact {
  id: string
  name: string
  role: string
  phone: string
  email: string
  isPrimary?: boolean
}

interface MessageContactModalProps {
  isOpen: boolean
  onClose: () => void
  contact: Contact | null
  onSend: (message: any) => void
}

export default function MessageContactModal({ isOpen, onClose, contact, onSend }: MessageContactModalProps) {
  const [form, setForm] = useState({
    type: "email",
    subject: "",
    message: "",
  })
  const [isSending, setIsSending] = useState(false)

  const handleSend = async () => {
    if (!form.message.trim()) {
      alert("Please enter a message")
      return
    }

    setIsSending(true)
    
    try {
      await onSend({
        contactId: contact?.id,
        contactName: contact?.name,
        type: form.type,
        subject: form.subject,
        message: form.message,
      })

      setForm({ type: "email", subject: "", message: "" })
      onClose()
    } catch (error) {
      console.error('Error sending message:', error)
    } finally {
      setIsSending(false)
    }
  }

  const handleCancel = () => {
    setForm({ type: "email", subject: "", message: "" })
    onClose()
  }

  if (!contact) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <MessageSquare className="h-5 w-5 mr-2" />
            Message {contact.name}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-gray-50 p-3 rounded-lg">
            <p className="font-medium text-sm">{contact.name}</p>
            <p className="text-xs text-gray-600">{contact.role}</p>
            <p className="text-xs text-gray-600">{contact.email}</p>
          </div>

          <div>
            <Label htmlFor="messageType">Message Type</Label>
            <Select value={form.type} onValueChange={(value) => setForm({ ...form, type: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="sms">SMS</SelectItem>
                <SelectItem value="internal">Internal Note</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.type === "email" && (
            <div>
              <Label htmlFor="messageSubject">Subject</Label>
              <Input
                id="messageSubject"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Enter subject"
              />
            </div>
          )}

          <div>
            <Label htmlFor="messageContent">Message</Label>
            <Textarea
              id="messageContent"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Enter your message..."
              rows={4}
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="outline" onClick={handleCancel} disabled={isSending}>
              Cancel
            </Button>
            <Button onClick={handleSend} className="bg-blue-600 hover:bg-blue-700" disabled={isSending}>
              {isSending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Message
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}