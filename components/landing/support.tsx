export function Support() {
  return (
    <section id="people" style={{ background: "var(--white)", borderBlock: "1px solid var(--rule)" }}>
      <div className="wrap ppl">
        <div>
          <span className="kick">Support</span>
          <h2 style={{ fontSize: "clamp(28px,3.4vw,42px)", fontWeight: 800, letterSpacing: "-.038em", marginTop: 16 }}>
            Technology when it helps. People when it matters.
          </h2>
          <p className="lede" style={{ marginTop: 18 }}>
            Use the portal when you want a quick update. When a pickup changes, a unit isn&apos;t ready or something
            needs attention, contact our operations team directly.
          </p>
          <div className="contactrow">
            <a className="btn btn-line" href="tel:+15145563597">
              (514) 556-3597
            </a>
            <a className="btn btn-line" href="mailto:orders@centralfleet.ca">
              orders@centralfleet.ca
            </a>
          </div>
          <p style={{ marginTop: 20, fontSize: 14, color: "var(--slate)" }}>
            Monday to Friday, 8:00 AM – 6:00 PM EST. Service in English and French.
          </p>
        </div>
        <div className="shot">
          <picture>
            <source
              type="image/avif"
              srcSet="/images/support/central-fleet-operations-team-940.avif 940w, /images/support/central-fleet-operations-team-640.avif 640w"
              sizes="(max-width:1080px) 100vw, 46vw"
            />
            <source
              type="image/webp"
              srcSet="/images/support/central-fleet-operations-team-940.webp 940w, /images/support/central-fleet-operations-team-640.webp 640w"
              sizes="(max-width:1080px) 100vw, 46vw"
            />
            <img
              src="/images/support/central-fleet-operations-team-940.jpg"
              srcSet="/images/support/central-fleet-operations-team-940.jpg 940w, /images/support/central-fleet-operations-team-640.jpg 640w"
              sizes="(max-width:1080px) 100vw, 46vw"
              alt="Central Fleet operations coordinator working transport files on a multi-screen desk"
              style={{ objectPosition: "38% 50%" }}
              loading="lazy"
              decoding="async"
            />
          </picture>
        </div>
      </div>
    </section>
  )
}
