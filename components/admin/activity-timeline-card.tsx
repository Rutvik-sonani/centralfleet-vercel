"use client"

import { useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type {
  ActivityTimelineItem,
  ActivityTimelineResendPayload,
  ActivityTimelineVariant,
} from "@/lib/utils/activity-timeline"
import { ResendNotificationDialog } from "@/components/admin/resend-notification-dialog"
import {
  Check,
  Clock,
  Loader2,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
} from "lucide-react"

export type { ActivityTimelineItem }

interface ActivityTimelineCardProps {
  items: ActivityTimelineItem[]
  onAddNote?: (content: string) => Promise<void>
  isSubmitting?: boolean
  /** Shown in empty state */
  emptyMessage?: ReactNode
  textareaPlaceholder?: string
  dialogDescription?: string
  /** Prefix for textarea id (a11y) when multiple cards on one page */
  formIdPrefix?: string
  /** Passed to resend API for email log context */
  resendRelatedEntityType?: string
  resendRelatedEntityId?: string
  /** Hide Add note action + dialog (read-only mode) */
  hideAddNote?: boolean
}

function buildResendInitialFromItem(item: ActivityTimelineItem): ActivityTimelineResendPayload {
  if (item.resend) return item.resend
  const parts = item.metaLine.split("•").map((s) => s.trim())
  const sentAtLabel = parts[0] || "—"
  const sentByLabel = parts.slice(1).join(" • ") || "—"
  const email = (item.description || "").match(/[\w.+-]+@[\w.-]+\.[\w.-]+/)
  return {
    recipient: email?.[0] || "",
    subject: item.title,
    body: item.description || "",
    sentByLabel,
    sentAtLabel,
  }
}

export function ActivityTimelineCard({
  items,
  onAddNote,
  isSubmitting = false,
  emptyMessage = 'No activity yet. Use "Add note" above or record actions to build this timeline.',
  textareaPlaceholder = "Write your note…",
  dialogDescription = "Visible to your team only. Customers do not see this note.",
  formIdPrefix = "activity-timeline",
  resendRelatedEntityType,
  resendRelatedEntityId,
  hideAddNote = false,
}: ActivityTimelineCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [resendOpen, setResendOpen] = useState(false)
  const [resendInitial, setResendInitial] = useState<ActivityTimelineResendPayload | null>(null)

  const handleSubmit = async () => {
    if (!onAddNote) return
    const t = draft.trim()
    if (!t) return
    try {
      await onAddNote(t)
      setDraft("")
      setDialogOpen(false)
    } catch {
      /* parent toasts; keep dialog open */
    }
  }

  const iconWrap = (child: ReactNode, boxClass: string) => (
    <div
      className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.05)] ${boxClass}`}
    >
      {child}
    </div>
  )

  const renderMarker = (variant: ActivityTimelineVariant) => {
    if (variant === "success") {
      return iconWrap(
        <Check className="h-4 w-4 text-white" strokeWidth={2.75} />,
        "rounded-full bg-[#7C3AED] ring-[3px] ring-white"
      )
    }
    if (variant === "email") {
      return iconWrap(
        <Mail className="h-3.5 w-3.5 text-white" strokeWidth={2.25} />,
        "rounded-[6px] bg-[#2563EB] ring-[3px] ring-white"
      )
    }
    if (variant === "system") {
      return iconWrap(
        <Clock className="h-4 w-4 text-[#A0AEC0]" strokeWidth={2} />,
        "rounded-full border border-[#E2E8F0] bg-[#F7FAFC] ring-[3px] ring-white"
      )
    }
    return iconWrap(
      <MessageSquare className="h-4 w-4 text-[#718096]" strokeWidth={2} />,
      "rounded-full border border-[#E2E8F0] bg-white ring-[3px] ring-white"
    )
  }

  return (
    <>
      <Card className="overflow-hidden rounded-xl border border-gray-200 bg-white font-sans shadow-[0_1px_2px_rgba(15,23,42,0.06)] antialiased">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-gray-200 px-6 py-5">
          <CardTitle className="text-base font-bold leading-none tracking-tight text-[#001F3F]">
            Activity Timeline
          </CardTitle>
          {!hideAddNote && onAddNote ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0 border-[#D1D5DB] bg-white text-[#111827] shadow-sm hover:bg-gray-50"
              onClick={() => setDialogOpen(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add note
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="px-6 py-6">
          {items.length > 0 ? (
            <div className="relative">
              <div
                className="pointer-events-none absolute bottom-2 left-4 top-2 w-px bg-[#E2E8F0]"
                aria-hidden
              />
              <ul className="relative m-0 list-none p-0">
                {items.map((row) => {
                  const showDescription = Boolean(
                    row.description && row.description.trim() !== row.title.trim()
                  )
                  return (
                    <li key={row.id} className="relative flex gap-3 pb-8 last:pb-0 sm:gap-4">
                      <div className="flex w-8 shrink-0 justify-center">{renderMarker(row.variant)}</div>
                      <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <h4 className="text-[14px] font-bold leading-tight text-[#001F3F]">{row.title}</h4>
                            {row.showEmailBadge && (
                              <span className="inline-flex items-center rounded-full bg-[#E0F2FE] px-2.5 py-0.5 text-[11px] font-medium leading-none text-[#0369A1]">
                                Email
                              </span>
                            )}
                          </div>
                          {showDescription && (
                            <p className="text-[13px] font-normal leading-snug text-[#4A5568]">
                              {row.description}
                            </p>
                          )}
                          <p className="text-[12px] font-normal leading-snug text-[#718096]">{row.metaLine}</p>
                        </div>
                        {row.variant === "email" && (
                          <button
                            type="button"
                            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md px-2 py-1 text-[13px] font-medium text-[#2563EB] transition-colors hover:bg-sky-50 hover:text-[#1D4ED8]"
                            onClick={() => {
                              setResendInitial(buildResendInitialFromItem(row))
                              setResendOpen(true)
                            }}
                          >
                            <RefreshCw className="h-3.5 w-3.5" strokeWidth={2} />
                            Resend
                          </button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F7FAFC] py-12 text-center">
              <Clock className="mx-auto mb-3 h-10 w-10 text-[#CBD5E0]" />
              <p className="text-[13px] leading-snug text-[#4A5568]">{emptyMessage}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {!hideAddNote && onAddNote ? (
        <Dialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open)
            if (!open) setDraft("")
          }}
        >
          <DialogContent className="gap-0 overflow-hidden rounded-xl border border-gray-200 p-0 sm:max-w-[440px]">
            <DialogHeader className="space-y-1 border-b border-[#E2E8F0] px-6 py-4 text-left">
              <DialogTitle className="font-sans text-base font-bold text-[#001F3F]">Add internal note</DialogTitle>
              <DialogDescription className="font-sans text-[13px] leading-snug text-[#4A5568]">
                {dialogDescription}
              </DialogDescription>
            </DialogHeader>
            <div className="px-6 py-4">
              <Label htmlFor={`${formIdPrefix}-body`} className="sr-only">
                Note
              </Label>
              <Textarea
                id={`${formIdPrefix}-body`}
                placeholder={textareaPlaceholder}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={5}
                className="min-h-[120px] resize-y border-[#E2E8F0] bg-[#F7FAFC] font-sans text-[13px] text-[#001F3F] placeholder:text-[#A0AEC0] focus-visible:ring-[#2563EB]"
              />
            </div>
            <DialogFooter className="gap-2 border-t border-gray-200 bg-[#FAFAFA] px-6 py-4 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="border-[#D1D5DB] bg-white"
                onClick={() => {
                  setDialogOpen(false)
                  setDraft("")
                }}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="bg-[#2563EB] hover:bg-[#1D4ED8]"
                onClick={() => void handleSubmit()}
                disabled={!draft.trim() || isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Add note"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      {resendInitial && (
        <ResendNotificationDialog
          open={resendOpen}
          onOpenChange={(o) => {
            setResendOpen(o)
            if (!o) setResendInitial(null)
          }}
          initial={resendInitial}
          relatedEntityType={resendRelatedEntityType}
          relatedEntityId={resendRelatedEntityId}
        />
      )}
    </>
  )
}
