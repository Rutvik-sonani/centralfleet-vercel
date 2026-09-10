const cards = [
  {
    key: "auction",
    title: "Auction purchases",
    text: "Bought it at auction? Send us the release information and the destination. We coordinate the pickup and get the unit moving to your dealership.",
    pos: "52% 52%",
    src: "/images/services/central-fleet-auction-purchase-940.jpg",
    jpg: "/images/services/central-fleet-auction-purchase-940.jpg 940w, /images/services/central-fleet-auction-purchase-640.jpg 640w, /images/services/central-fleet-auction-purchase-480.jpg 480w",
    webp: "/images/services/central-fleet-auction-purchase-940.webp 940w, /images/services/central-fleet-auction-purchase-640.webp 640w, /images/services/central-fleet-auction-purchase-480.webp 480w",
    avif: "/images/services/central-fleet-auction-purchase-940.avif 940w, /images/services/central-fleet-auction-purchase-640.avif 640w, /images/services/central-fleet-auction-purchase-480.avif 480w",
  },
  {
    key: "trade",
    title: "Dealer trades",
    text: "Move vehicles between dealerships without putting unnecessary kilometres on the unit or tying up your staff for half a day.",
    pos: "50% 50%",
    src: "/images/services/central-fleet-hawkesbury-dealer-trade-1200.jpg",
    jpg: "/images/services/central-fleet-hawkesbury-dealer-trade-1200.jpg 1200w, /images/services/central-fleet-hawkesbury-dealer-trade-940.jpg 940w, /images/services/central-fleet-hawkesbury-dealer-trade-640.jpg 640w, /images/services/central-fleet-hawkesbury-dealer-trade-480.jpg 480w",
    webp: "/images/services/central-fleet-hawkesbury-dealer-trade-1200.webp 1200w, /images/services/central-fleet-hawkesbury-dealer-trade-940.webp 940w, /images/services/central-fleet-hawkesbury-dealer-trade-640.webp 640w, /images/services/central-fleet-hawkesbury-dealer-trade-480.webp 480w",
    avif: "/images/services/central-fleet-hawkesbury-dealer-trade-1200.avif 1200w, /images/services/central-fleet-hawkesbury-dealer-trade-940.avif 940w, /images/services/central-fleet-hawkesbury-dealer-trade-640.avif 640w, /images/services/central-fleet-hawkesbury-dealer-trade-480.avif 480w",
  },
  {
    key: "load",
    title: "Inventory transfers",
    text: "Move single units or full loads between stores while your team stays focused on selling and running the dealership.",
    pos: "42% 52%",
    src: "/images/services/central-fleet-inventory-transfer-940.jpg",
    jpg: "/images/services/central-fleet-inventory-transfer-940.jpg 940w, /images/services/central-fleet-inventory-transfer-640.jpg 640w, /images/services/central-fleet-inventory-transfer-480.jpg 480w",
    webp: "/images/services/central-fleet-inventory-transfer-940.webp 940w, /images/services/central-fleet-inventory-transfer-640.webp 640w, /images/services/central-fleet-inventory-transfer-480.webp 480w",
    avif: "/images/services/central-fleet-inventory-transfer-940.avif 940w, /images/services/central-fleet-inventory-transfer-640.avif 640w, /images/services/central-fleet-inventory-transfer-480.avif 480w",
  },
]

const sizes = "(max-width:760px) 92vw, (max-width:1080px) 46vw, 30vw"

export function Dealerships() {
  return (
    <section id="dealers">
      <div className="wrap">
        <div className="shead">
          <span className="kick">For dealerships</span>
          <h2>Transport built around the way dealerships buy and move inventory.</h2>
          <p className="lede">
            Auction purchases, dealer trades and units moving between stores. Send us the move and your staff stops
            coordinating transport for the rest of the day.
          </p>
        </div>
        <div className="uc" id="ucs">
          {cards.map((c) => (
            <article className="ucard" key={c.key}>
              <div className="im">
                <picture>
                  <source type="image/avif" srcSet={c.avif} sizes={sizes} />
                  <source type="image/webp" srcSet={c.webp} sizes={sizes} />
                  <img
                    src={c.src}
                    srcSet={c.jpg}
                    sizes={sizes}
                    alt={c.title}
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: c.pos }}
                  />
                </picture>
              </div>
              <div className="bd">
                <h3>{c.title}</h3>
                <p>{c.text}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="more">
          Also moving a personal vehicle, or something enclosed?{" "}
          <a href="tel:+15145563597">Call the office</a> and we&apos;ll price it the same way.
        </p>
      </div>
    </section>
  )
}
