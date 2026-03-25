"use client"

import { useMemo, useState } from "react"

type QuoteItem = {
  id: string
  pickupCity?: string
  deliveryCity?: string
  validUntil?: string
  vehicles: Array<{ year: string; make: string; model: string }>
}

type Props = {
  carrierName: string
  quotes: QuoteItem[]
  activeQuoteId: string
  onOpenQuote: (id: string) => void
}

function fmtShort(dateStr?: string) {
  if (!dateStr) return ""
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString("en-CA", { month: "short", day: "numeric" })
}

function deadlineDays(dateStr?: string) {
  if (!dateStr) return 999
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return 999
  const now = new Date()
  return Math.ceil((d.getTime() - now.getTime()) / 86400000)
}

function urgClass(dateStr?: string) {
  const n = deadlineDays(dateStr)
  return n <= 4 ? "urg" : n <= 9 ? "soon" : "norm"
}

function WarnIcon() {
  return (
    <svg
      width="10"
      height="10"
      className="ic"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  )
}

export default function QuoteSidebar({ carrierName, quotes, activeQuoteId, onOpenQuote }: Props) {
  const [openPending, setOpenPending] = useState(true)
  const [openCompleted, setOpenCompleted] = useState(false)
  const [openDeclined, setOpenDeclined] = useState(false)

  const responded = 0
  const total = Math.max(quotes.length + responded, 1)
  const pct = (responded / total) * 100

  const pendingQuotes = useMemo(() => quotes, [quotes])

  return (
    <aside className="sidebar">
      <div className="sb-prog">
        <p className="sbp-lbl">Session Progress</p>
        <div className="sbp-track">
          <div className="sbp-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="sbp-meta">
          <span className="sbp-done">
            {responded} of {total} responded
          </span>
          <span className="sbp-pend">{pendingQuotes.length} pending</span>
        </div>
      </div>

      <div className="sb-sections">
        {/* Pending */}
        <div className="sb-sec">
          <button
            type="button"
            className={`sb-sec-hdr ${openPending ? "open" : ""}`}
            onClick={() => setOpenPending((v) => !v)}
          >
            <div className="sb-sec-icon pend">
              <svg
                width="14"
                height="14"
                className="ic"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <circle cx="3" cy="6" r=".5" fill="currentColor" />
                <circle cx="3" cy="12" r=".5" fill="currentColor" />
                <circle cx="3" cy="18" r=".5" fill="currentColor" />
              </svg>
            </div>
            <span className="sb-sec-title">Pending Quotes</span>
            <span className={`sb-sec-cnt ${pendingQuotes.length > 0 ? "has" : ""}`}>
              {pendingQuotes.length}
            </span>
            <span className="sb-chev">
              <svg
                width="14"
                height="14"
                className="ic"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </button>

          <div className={`sb-sec-body ${openPending ? "open" : ""}`}>
            {pendingQuotes.length === 0 ? (
              <div style={{ padding: "10px 13px", fontSize: 12, color: "var(--n400)" }}>
                No pending quotes
              </div>
            ) : (
              pendingQuotes.map((q) => {
                const isCurrent = q.id === activeQuoteId
                const v1 = q.vehicles?.[0]
                const extra = q.vehicles.length > 1 ? (
                  <span className="sqi-vmore">+{q.vehicles.length - 1} more</span>
                ) : null
                const urg = urgClass(q.validUntil)
                const urgDate = fmtShort(q.validUntil)

                return (
                  <div
                    key={q.id}
                    className={`sqi ${isCurrent ? "sqi-cur" : ""}`}
                    onClick={() => onOpenQuote(q.id)}
                  >
                    <div className="sqi-top">
                      <span className={`sqi-dl ${urg}`}>
                        {urg === "urg" ? <WarnIcon /> : null}
                        {urgDate}
                        {urg === "urg" ? " · Urgent" : null}
                        {urg === "soon" ? " · Soon" : null}
                      </span>
                      {isCurrent ? (
                        <span className="sqi-status viewing">Viewing</span>
                      ) : (
                        <span className="sqi-status pend">Pending</span>
                      )}
                    </div>
                    <div className="sqi-id">{q.id}</div>
                    <div className="sqi-route">
                      {(q.pickupCity || "").trim()} → {(q.deliveryCity || "").trim()}
                    </div>
                    <div className="sqi-veh">
                      <svg
                        width="11"
                        height="11"
                        className="ic"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="1" y="3" width="15" height="13" rx="1" />
                        <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                        <circle cx="5.5" cy="18.5" r="2.5" />
                        <circle cx="18.5" cy="18.5" r="2.5" />
                      </svg>
                      {v1 ? `${v1.year} ${v1.make} ${v1.model}` : "Vehicle"} {extra}
                    </div>

                    <button
                      type="button"
                      className="sqi-btn"
                      onClick={(e) => {
                        e.stopPropagation()
                        onOpenQuote(q.id)
                      }}
                    >
                      Open Quote{" "}
                      <svg
                        width="11"
                        height="11"
                        className="ic"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Completed (UI present; data wiring comes from backend when available) */}
        <div className="sb-sec">
          <button
            type="button"
            className={`sb-sec-hdr ${openCompleted ? "open" : ""}`}
            onClick={() => setOpenCompleted((v) => !v)}
          >
            <div className="sb-sec-icon comp">
              <svg
                width="14"
                height="14"
                className="ic"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="sb-sec-title">Completed</span>
            <span className="sb-sec-cnt">0</span>
            <span className="sb-chev">
              <svg
                width="14"
                height="14"
                className="ic"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </button>
          <div className={`sb-sec-body ${openCompleted ? "open" : ""}`}>
            <div style={{ padding: "10px 13px", fontSize: 12, color: "var(--n400)" }}>
              No completed quotes
            </div>
          </div>
        </div>

        {/* Declined (UI present; data wiring comes from backend when available) */}
        <div className="sb-sec">
          <button
            type="button"
            className={`sb-sec-hdr ${openDeclined ? "open" : ""}`}
            onClick={() => setOpenDeclined((v) => !v)}
          >
            <div className="sb-sec-icon decl">
              <svg
                width="14"
                height="14"
                className="ic"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M15 9l-6 6M9 9l6 6" />
              </svg>
            </div>
            <span className="sb-sec-title">Declined</span>
            <span className="sb-sec-cnt red">0</span>
            <span className="sb-chev">
              <svg
                width="14"
                height="14"
                className="ic"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </button>
          <div className={`sb-sec-body ${openDeclined ? "open" : ""}`}>
            <div style={{ padding: "10px 13px", fontSize: 12, color: "var(--n400)" }}>
              No declined quotes
            </div>
          </div>
        </div>

        <div style={{ padding: "0 2px", fontSize: 12, color: "var(--n400)" }}>{carrierName}</div>
      </div>
    </aside>
  )
}

