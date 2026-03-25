"use client"

import { useEffect, useState } from "react"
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
import { Loader2, Mail, Send } from "lucide-react"
import type { ActivityTimelineResendPayload } from "@/lib/utils/activity-timeline"
import { useToast } from "@/hooks/use-toast"

interface ResendNotificationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: ActivityTimelineResendPayload
  /** For audit / email log (e.g. quote id string) */
  relatedEntityType?: string
  relatedEntityId?: string
  onSent?: () => void
}

export function ResendNotificationDialog({
  open,
  onOpenChange,
  initial,
  relatedEntityType,
  relatedEntityId,
  onSent,
}: ResendNotificationDialogProps) {
  const { toast } = useToast()
  const [recipient, setRecipient] = useState("")
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Reset when opening or initial changes
  useEffect(() => {
    if (!open) return
    setRecipient(initial.recipient)
    setSubject(initial.subject)
    setMessage(initial.body)
    setError(null)
  }, [open, initial.recipient, initial.subject, initial.body, initial.sentByLabel, initial.sentAtLabel])

  const effectiveSentAt = initial.sentAtLabel || "—"
  const effectiveSentBy = initial.sentByLabel || "—"

  const handleSubmit = async () => {
    if (!recipient.trim() || !subject.trim()) {
      setError("Recipient and subject are required.")
      return
    }
    setSending(true)
    setError(null)
    try {
      const res = await fetch("/api/admin/notifications/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientEmail: recipient.trim(),
          subject: subject.trim(),
          body: message,
          relatedEntityType,
          relatedEntityId,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || "Failed to send")
      }
      toast({
        title: "Notification sent",
        description: "The email was queued and will be delivered shortly.",
      })
      onSent?.()
      onOpenChange(false)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to send email")
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-lg flex-col gap-0 overflow-hidden rounded-xl border border-gray-200 p-0 shadow-lg sm:max-w-[560px]">
        <DialogHeader className="shrink-0 space-y-0 border-b border-[#E5E7EB] px-6 pb-4 pt-6">
          <div className="flex items-start gap-3 pr-8">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-100">
              <Mail className="h-5 w-5 text-sky-600" strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <DialogTitle className="text-left text-lg font-bold text-[#001F3F]">
                Resend Notification
              </DialogTitle>
              <DialogDescription className="text-left text-sm text-[#4A5568]">
                Edit and resend this notification
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="mb-5 rounded-lg bg-[#F9FAFB] px-4 py-3 text-sm leading-relaxed text-[#4B5563]">
            Originally sent by{" "}
            <span className="font-semibold text-[#111827]">{effectiveSentBy}</span>
            {" on "}
            <span className="font-semibold text-[#111827]">{effectiveSentAt}</span>
          </div>

          {error && (
            <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="resend-recipient" className="text-sm font-semibold text-[#374151]">
                Recipient
              </Label>
              <Input
                id="resend-recipient"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="rounded-md border-[#E5E7EB] bg-white text-[13px] text-[#111827]"
                placeholder="email@example.com"
                autoComplete="email"
              />
              <p className="text-xs text-[#9CA3AF]">You can change the recipient if needed</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="resend-subject" className="text-sm font-semibold text-[#374151]">
                Subject
              </Label>
              <Input
                id="resend-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-md border-[#E5E7EB] bg-white text-[13px] text-[#111827]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="resend-body" className="text-sm font-semibold text-[#374151]">
                Message Content
              </Label>
              <Textarea
                id="resend-body"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={14}
                className="max-h-[min(320px,40vh)] min-h-[180px] resize-y rounded-md border-[#E5E7EB] bg-white font-sans text-[13px] leading-relaxed text-[#111827]"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="shrink-0 gap-2 border-t border-[#E5E7EB] bg-[#FAFAFA] px-6 py-4 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="rounded-md border-[#D1D5DB] bg-white text-[#111827]"
            onClick={() => onOpenChange(false)}
            disabled={sending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="rounded-md bg-[#2563EB] hover:bg-[#1D4ED8]"
            onClick={() => void handleSubmit()}
            disabled={sending || !recipient.trim() || !subject.trim()}
          >
            {sending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending…
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" strokeWidth={2} />
                Resend Notification
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
