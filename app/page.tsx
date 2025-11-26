import { Header } from "@/components/landing/header"
import { Hero } from "@/components/landing/hero"
import { Stats } from "@/components/landing/stats"
import { Services } from "@/components/landing/services"
import { CustomerPortal } from "@/components/landing/customer-portal"
import { Testimonials } from "@/components/landing/testimonials"
import { FAQ } from "@/components/landing/faq"
import { Footer } from "@/components/landing/footer"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <Hero />
      {/* <Stats /> */}
      <Services />
      <CustomerPortal />
      <Testimonials />
      <FAQ />
      <Footer />
    </div>
  )
}
