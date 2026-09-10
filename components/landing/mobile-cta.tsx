"use client"

import { useEffect, useState } from "react"

/** Mobile sticky CTA — matches handoff `#mcta` */
export function MobileCta() {
  const [on, setOn] = useState(false)

  useEffect(() => {
    const onScroll = () => setOn(window.scrollY > 600)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <div className={`mcta${on ? " on" : ""}`} id="mcta">
      <a className="btn btn-g btn-lg btn-full" href="#quote">
        Get a Quote
      </a>
    </div>
  )
}
