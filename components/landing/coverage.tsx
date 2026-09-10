const facts = [
  "Local moves and long-haul lanes.",
  "Open transport as standard, enclosed when the unit calls for it.",
  "Single vehicles through to multi-unit loads.",
  "Dealer, auction and inventory-transfer transportation.",
]

export function Coverage() {
  return (
    <section id="coverage" className="dark">
      <div className="wrap cov">
        <div>
          <span className="kick d">Coverage</span>
          <h2 style={{ fontSize: "clamp(29px,3.6vw,44px)", fontWeight: 800, letterSpacing: "-.038em", marginTop: 16 }}>
            Vehicle transport across Canada.
          </h2>
          <p className="lede" style={{ marginTop: 18 }}>
            From local dealer trades to long-haul inventory moves, Central Fleet coordinates vehicle transportation
            across Canada for dealerships, automotive groups and auction purchases. Tell us the two ends and we&apos;ll
            come back with the price and the timing.
          </p>
          <div className="covfacts" id="cfacts">
            {facts.map((f) => (
              <div key={f}>
                <span className="ic">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3.5 12h17M14 5.5 20.5 12 14 18.5" />
                  </svg>
                </span>
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="mapbox" style={{ background: "var(--asphalt2)", borderRadius: 16, overflow: "hidden", padding: 24 }}>
            <img
              src="/canada_map.svg"
              alt="Map of Canada showing provinces Central Fleet serves"
              style={{ width: "100%", height: "auto", opacity: 0.85, filter: "invert(1) brightness(1.2)" }}
            />
          </div>
          <div className="maplegend" id="mlegend">
            <span>Automotive markets we serve</span>
            <span>Example lanes</span>
          </div>
        </div>
      </div>
    </section>
  )
}
