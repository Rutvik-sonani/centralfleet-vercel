"use client"

import { useMemo } from "react"

type TimelineEvent = {
  id: string
  label: string
  time: string
  canResend?: boolean
}

type Props = {
  open: boolean
  onToggle: () => void
  events?: TimelineEvent[]
  onResendClick?: () => void
}

export default function TimelineSection({ open, onToggle, events, onResendClick }: Props) {
  const safeEvents = useMemo(() => events ?? [], [events])

  return (
    <div className="tl-wrap">
      <button type="button" className={`tl-toggle ${open ? "open" : ""}`} onClick={onToggle}>
        <svg
          width="13"
          height="13"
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
        &nbsp;Activity
        <span className="tl-count">({safeEvents.length} events)</span>
        <span className="tl-chev">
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

      <div className={`tl-body ${open ? "open" : ""}`}>
        <div className="tl-inner">
          {safeEvents.length === 0 ? (
            <div className="tl-item" style={{ borderBottom: "none" }}>
              <div className="tl-dot">
                <svg
                  width="12"
                  height="12"
                  className="ic"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="tl-content">
                <div className="tl-label">No activity yet</div>
                <div className="tl-time">—</div>
              </div>
            </div>
          ) : (
            safeEvents.map((e) => (
              <div key={e.id} className="tl-item">
                <div className="tl-dot">
                  <svg
                    width="12"
                    height="12"
                    className="ic"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="tl-content">
                  <div className="tl-label">{e.label}</div>
                  <div className="tl-time">{e.time}</div>
                  {e.canResend && (
                    <button type="button" className="tl-resend" onClick={onResendClick}>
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
                        <line x1="22" y1="2" x2="11" y2="13" />
                        <polygon points="22 2 15 22 11 13 2 9 22 2" />
                      </svg>
                      Resend
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

