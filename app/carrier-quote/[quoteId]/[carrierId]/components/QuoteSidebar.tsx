"use client"

import { useEffect, useMemo, useRef, useState } from "react"

type QuoteStatus = "pending" | "completed" | "declined"

type QuoteItem = {
  id: string
  pickupCity?: string
  deliveryCity?: string
  validUntil?: string
  vehicles: Array<{ year: string; make: string; model: string }>
  status?: QuoteStatus
}

type Props = {
  carrierName: string
  quotes: QuoteItem[]
  activeQuoteId: string
  onOpenQuote: (id: string) => void
}

function fmtShort(dateStr?: string) {
  if (!dateStr) return ""
  const d = parseValidUntil(dateStr)
  if (!d) return dateStr
  return d.toLocaleDateString("en-CA", { month: "short", day: "numeric" })
}

function deadlineDays(dateStr?: string) {
  if (!dateStr) return 999
  const d = parseValidUntil(dateStr)
  if (!d) return 999
  const now = new Date()
  return Math.ceil((d.getTime() - now.getTime()) / 86400000)
}

function urgClass(dateStr?: string) {
  const n = deadlineDays(dateStr)
  return n <= 4 ? "urg" : n <= 9 ? "soon" : "norm"
}

function parseValidUntil(dateStr: string): Date | null {
  // Supports `YYYY-MM-DD` (common for @db.Date) without UTC shifting the day.
  const isYMD = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
  if (isYMD) {
    const [y, m, d] = dateStr.split("-").map((x) => Number(x))
    if (!y || !m || !d) return null
    return new Date(y, m - 1, d)
  }

  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return null
  return d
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
  const pendingQuotes = useMemo(() => quotes.filter((q) => !q.status || q.status === "pending"), [quotes])
  const completedQuotes = useMemo(() => quotes.filter((q) => q.status === "completed"), [quotes])
  const declinedQuotes = useMemo(() => quotes.filter((q) => q.status === "declined"), [quotes])

  const activeQuote = useMemo(() => quotes.find((q) => q.id === activeQuoteId), [quotes, activeQuoteId])
  const didInitOpenSectionRef = useRef(false)
  const [openSection, setOpenSection] = useState<QuoteStatus | null>(null)

  const pendingBodyRef = useRef<HTMLDivElement | null>(null)
  const completedBodyRef = useRef<HTMLDivElement | null>(null)
  const declinedBodyRef = useRef<HTMLDivElement | null>(null)

  const responded = completedQuotes.length + declinedQuotes.length
  const total = Math.max(pendingQuotes.length + responded, 1)
  const pct = (responded / total) * 100

  useEffect(() => {
    // On first load, open the section that matches the active quote from the URL.
    // This prevents a "wrong empty section" layout flash.
    if (didInitOpenSectionRef.current) return
    if (quotes.length === 0) return

    const desired = activeQuote?.status
    if (desired) {
      setOpenSection(desired)
    } else if (pendingQuotes.length > 0) {
      setOpenSection("pending")
    } else if (completedQuotes.length > 0) {
      setOpenSection("completed")
    } else if (declinedQuotes.length > 0) {
      setOpenSection("declined")
    } else {
      setOpenSection(null)
    }

    didInitOpenSectionRef.current = true
  }, [activeQuote?.status, completedQuotes.length, declinedQuotes.length, pendingQuotes.length, quotes.length])

  useEffect(() => {
    // Keep one section open at a time.
    // If current open section becomes empty, switch to the first non-empty section.
    if (!openSection) return

    const isEmpty =
      openSection === "pending"
        ? pendingQuotes.length === 0
        : openSection === "completed"
          ? completedQuotes.length === 0
          : declinedQuotes.length === 0

    if (!isEmpty) return

    if (pendingQuotes.length > 0) setOpenSection("pending")
    else if (completedQuotes.length > 0) setOpenSection("completed")
    else if (declinedQuotes.length > 0) setOpenSection("declined")
    else setOpenSection(null)
  }, [openSection, pendingQuotes.length, completedQuotes.length, declinedQuotes.length])

  // Ensure the currently opened section is visible (prevents the "last one cut" issue).
  useEffect(() => {
    if (!openSection) return

    const node =
      openSection === "pending" ? pendingBodyRef.current : openSection === "completed" ? completedBodyRef.current : declinedBodyRef.current

    if (!node) return
    requestAnimationFrame(() => {
      // Align the expanded section body to the top of the visible area.
      // This avoids cases where `nearest` causes header/text to look clipped.
      node.scrollIntoView({ block: "start" })
    })
  }, [openSection, pendingQuotes.length, completedQuotes.length, declinedQuotes.length])

  const toggleSection = (section: QuoteStatus) => {
    setOpenSection((curr) => {
      if (curr === section) return null
      return section
    })
  }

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
            className={`sb-sec-hdr ${openSection === "pending" ? "open" : ""}`}
            onClick={() => toggleSection("pending")}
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

          <div
            ref={pendingBodyRef}
            className={`sb-sec-body ${openSection === "pending" ? "open" : ""}`}
          >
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
                        {urg === "urg" ? " - Urgent" : null}
                        {urg === "soon" ? " - Soon" : null}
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

                    {!isCurrent ? (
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
                    ) : null}
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Completed */}
        <div className="sb-sec">
          <button
            type="button"
            className={`sb-sec-hdr ${openSection === "completed" ? "open" : ""}`}
            onClick={() => toggleSection("completed")}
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
            <span className="sb-sec-cnt">{completedQuotes.length}</span>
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
          <div
            ref={completedBodyRef}
            className={`sb-sec-body ${openSection === "completed" ? "open" : ""}`}
          >
            {completedQuotes.length === 0 ? (
              <div style={{ padding: "10px 13px", fontSize: 12, color: "var(--n400)" }}>No completed quotes</div>
            ) : (
              completedQuotes.map((q) => {
                const isCurrent = q.id === activeQuoteId
                const v1 = q.vehicles?.[0]
                const urg = urgClass(q.validUntil)
                const urgDate = fmtShort(q.validUntil)

                return (
                  <div key={q.id} className={`sqi ${isCurrent ? "sqi-cur" : ""}`} onClick={() => onOpenQuote(q.id)}>
                    <div className="sqi-top">
                      <span className={`sqi-dl ${urg}`}>
                        {urg === "urg" ? <WarnIcon /> : null}
                        {urgDate}
                        {urg === "urg" ? " - Urgent" : null}
                        {urg === "soon" ? " - Soon" : null}
                      </span>
                      <span className="sqi-status submitted">Submitted</span>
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
                      {v1 ? `${v1.year} ${v1.make} ${v1.model}` : "Vehicle"}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Declined */}
        <div className="sb-sec">
          <button
            type="button"
            className={`sb-sec-hdr ${openSection === "declined" ? "open" : ""}`}
            onClick={() => toggleSection("declined")}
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
            <span className="sb-sec-cnt red">{declinedQuotes.length}</span>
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
          <div
            ref={declinedBodyRef}
            className={`sb-sec-body ${openSection === "declined" ? "open" : ""}`}
          >
            {declinedQuotes.length === 0 ? (
              <div style={{ padding: "10px 13px", fontSize: 12, color: "var(--n400)" }}>No declined quotes</div>
            ) : (
              declinedQuotes.map((q) => {
                const isCurrent = q.id === activeQuoteId
                const v1 = q.vehicles?.[0]
                const urg = urgClass(q.validUntil)
                const urgDate = fmtShort(q.validUntil)

                return (
                  <div key={q.id} className={`sqi ${isCurrent ? "sqi-cur" : ""}`} onClick={() => onOpenQuote(q.id)}>
                    <div className="sqi-top">
                      <span className={`sqi-dl ${urg}`}>
                        {urg === "urg" ? <WarnIcon /> : null}
                        {urgDate}
                        {urg === "urg" ? " - Urgent" : null}
                        {urg === "soon" ? " - Soon" : null}
                      </span>
                      <span className="sqi-status declined">Declined</span>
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
                      {v1 ? `${v1.year} ${v1.make} ${v1.model}` : "Vehicle"}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

      </div>
    </aside>
  )
}

