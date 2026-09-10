"use client"

import { useEffect, useRef } from "react"

const steps = [
  ["Request a quote", "Tell us what you're moving, where it's going and the vehicle details."],
  ["Review your price", "We send the transport price in writing. Approve it and the move is booked."],
  ["We coordinate the transport", "Central Fleet arranges pickup and delivery with the contacts at both ends."],
  ["Follow the move", "Track progress and keep transport paperwork organized in your customer portal."],
] as const

export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          el.classList.add("go")
          el.querySelectorAll(".tl-node").forEach((nd, i) => {
            setTimeout(() => nd.classList.add("lit"), 140 + i * 380)
          })
          io.disconnect()
        })
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <section id="process" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="shead">
          <span className="kick">How it works</span>
          <h2>From quote to delivery.</h2>
        </div>
        <div className="tl-d" id="tld" ref={ref}>
          <div className="tl-track">
            {steps.map((_, i) => (
              <div className="tl-node" key={i}>
                <span className="dot">{String(i + 1).padStart(2, "0")}</span>
                <span className="seg">
                  <i />
                </span>
              </div>
            ))}
          </div>
          <div className="tl-text">
            {steps.map(([title, body]) => (
              <div className="tl-step" key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="tl-m" id="tlm">
          {steps.map(([title, body], i) => (
            <div className="tl-mi" key={title}>
              <span className="dot">{String(i + 1).padStart(2, "0")}</span>
              <div className="bd">
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
