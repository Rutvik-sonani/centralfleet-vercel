"use client"

import Image from "next/image"

type Props = {
  carrierName: string
  responded: number
  total: number
}

export default function CarrierQuoteHeader({ carrierName, responded, total }: Props) {
  const safeTotal = Math.max(total, 1)
  const pct = Math.min(100, Math.max(0, (responded / safeTotal) * 100))

  return (
    <header className="hdr">
      <div className="hdr-in">
        <a className="logo" href="#" onClick={(e) => e.preventDefault()}>
          <Image
            src="/centralfleet.jpeg"
            alt="Central Fleet"
            width={56}
            height={56}
            className="logo-img"
            priority
          />
        </a>

        <div className="hdr-right">
          <div className="hdr-prog">
            <div className="hp-track">
              <div className="hp-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="hp-txt">
              {responded} of {safeTotal}
            </span>
          </div>
          <span className="hdr-carrier">{carrierName}</span>
        </div>
      </div>
    </header>
  )
}

