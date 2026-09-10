"use client"

import { useState } from "react"
import Link from "next/link"

const benefits = [
  ["Quotes", "Review and approve transport pricing."],
  ["Active transports", "See what's moving and follow its progress."],
  ["Documents", "Keep transport paperwork connected to the move."],
  ["History", "See previous transports when you need them."],
] as const

const tabs = ["Quotes", "Active transports", "Order detail", "Documents"] as const

export function CustomerPortal() {
  const [tab, setTab] = useState(0)

  return (
    <section id="portal">
      <div className="wrap pgrid">
        <div>
          <span className="kick">Customer portal</span>
          <h2 style={{ fontSize: "clamp(29px,3.6vw,44px)", fontWeight: 800, letterSpacing: "-.038em", marginTop: 16 }}>
            Your transports. One place.
          </h2>
          <p className="lede" style={{ marginTop: 18 }}>
            Review quotes, follow active transports and keep shipment information organized — without digging through
            email threads or making three phone calls to find out where a vehicle is.
          </p>
          <div className="pben" id="pbens">
            {benefits.map(([title, text]) => (
              <div className="pb" key={title}>
                <span className="ic">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6.6 9.3 17.4 4 12.2" />
                  </svg>
                </span>
                <div>
                  <b>{title}</b>
                  <span>{text}</span>
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 28 }}>
            <Link className="btn btn-g" href="/login">
              Customer Login
            </Link>
          </div>
        </div>
        <div>
          <div className="pui">
            <div className="ptabs" id="ptabs" role="tablist">
              {tabs.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={tab === i}
                  className={tab === i ? "on" : undefined}
                  onClick={() => setTab(i)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="ppane" id="ppane" role="tabpanel" tabIndex={0}>
              {tab === 0 && (
                <>
                  <div className="orow">
                    <div>
                      <div className="id">Q-10482</div>
                      <div className="tt">Mississauga, ON → Laval, QC</div>
                    </div>
                    <span className="pill wait">Awaiting approval</span>
                  </div>
                  <div className="orow">
                    <div>
                      <div className="id">Q-10471</div>
                      <div className="tt">Toronto, ON → Calgary, AB</div>
                    </div>
                    <span className="pill live">Approved</span>
                  </div>
                  <div className="orow">
                    <div>
                      <div className="id">Q-10455</div>
                      <div className="tt">Montréal, QC → Halifax, NS</div>
                    </div>
                    <span className="pill done">Expired</span>
                  </div>
                </>
              )}
              {tab === 1 && (
                <>
                  <div className="orow">
                    <div>
                      <div className="id">ORD-2291</div>
                      <div className="tt">2 units · In transit</div>
                    </div>
                    <span className="pill live">In transit</span>
                  </div>
                  <div className="orow">
                    <div>
                      <div className="id">ORD-2284</div>
                      <div className="tt">1 unit · Pickup Mon</div>
                    </div>
                    <span className="pill wait">Scheduled</span>
                  </div>
                </>
              )}
              {tab === 2 && (
                <div className="tl">
                  <div className="tli ok">
                    <div className="mk">
                      <i />
                    </div>
                    <div>
                      <div className="tx">Quote approved</div>
                      <div className="dt">Mon 7 Sep, 10:14</div>
                    </div>
                  </div>
                  <div className="tli ok">
                    <div className="mk">
                      <i />
                    </div>
                    <div>
                      <div className="tx">Picked up in Mississauga, ON</div>
                      <div className="dt">Tue 8 Sep, 08:41</div>
                    </div>
                  </div>
                  <div className="tli">
                    <div className="mk">
                      <i />
                    </div>
                    <div>
                      <div className="tx">Delivery to Laval, QC</div>
                      <div className="dt">Expected Wed 9 Sep</div>
                    </div>
                  </div>
                </div>
              )}
              {tab === 3 && (
                <>
                  <div className="docr">
                    <span>Bill of lading — pickup</span>
                    <span className="sz">PDF</span>
                  </div>
                  <div className="docr">
                    <span>Condition photos (12)</span>
                    <span className="sz">ZIP</span>
                  </div>
                  <div className="docr">
                    <span>Invoice INV-2026-0412</span>
                    <span className="sz">PDF</span>
                  </div>
                </>
              )}
            </div>
          </div>
          <p className="pnote">
            Interface shown is a representation of the customer portal built from the live application.
          </p>
        </div>
      </div>
    </section>
  )
}
