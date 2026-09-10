import Link from "next/link"

export function Footer() {
  return (
    <footer id="contact">
      <div className="wrap">
        <div className="fgrid">
          <div>
            <img
              className="flogo"
              src="/logos/central-fleet-logo-light.png"
              width={350}
              height={132}
              alt="Central Fleet"
            />
            <p className="d">Vehicle transport for dealerships and automotive businesses across Canada.</p>
          </div>
          <div>
            <h5>Company</h5>
            <ul className="fl">
              <li>
                <a href="#dealers">For Dealerships</a>
              </li>
              <li>
                <a href="#process">How it works</a>
              </li>
              <li>
                <a href="#coverage">Coverage</a>
              </li>
              <li>
                <a href="#people">About</a>
              </li>
            </ul>
          </div>
          <div>
            <h5>Customers</h5>
            <ul className="fl">
              <li>
                <a href="#quote">Get a Quote</a>
              </li>
              <li>
                <Link href="/register">Create account</Link>
              </li>
              <li>
                <Link href="/login">Customer Login</Link>
              </li>
              <li>
                <a href="#faq">FAQ</a>
              </li>
            </ul>
          </div>
          <div>
            <h5>Contact</h5>
            <ul className="fl">
              <li>
                <a href="tel:+15145563597">(514) 556-3597</a>
              </li>
              <li>
                <a href="mailto:orders@centralfleet.ca">orders@centralfleet.ca</a>
              </li>
              <li>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=1680+Bd+Marie-Victorin%2C+Longueuil%2C+QC+J4G+1A5"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="addr">
                    1680 Bd Marie-Victorin
                    <br />
                    Longueuil, QC J4G 1A5
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="fbot">
          <span>© 2026 Central Fleet. All rights reserved.</span>
          <span className="lk">
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
          </span>
        </div>
      </div>
    </footer>
  )
}
