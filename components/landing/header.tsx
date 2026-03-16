"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Menu, X } from "lucide-react"
import { AuthButton } from "@/components/auth/auth-button"

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const scrollToQuoteForm = () => {
    const quoteForm = document.querySelector("#quote-form")
    if (quoteForm) {
      quoteForm.scrollIntoView({ behavior: "smooth" })
      quoteForm.classList.add("animate-bounce")
      setTimeout(() => {
        quoteForm.classList.remove("animate-bounce")
      }, 1000)
    }
  }

  const scrollToServices = () => {
    const servicesSection = document.querySelector("#services")
    if (servicesSection) {
      servicesSection.scrollIntoView({ behavior: "smooth" })
    }
  }

  const scrollToPortal = () => {
    const portalSection = document.querySelector("#portal")
    if (portalSection) {
      portalSection.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200/60 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href={"/"}>
              <Image
                src="/centralfleet.jpeg"
                alt="Central Fleet"
                width={180}
                height={60}
                priority
                className="h-10 w-auto"
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <button
              onClick={scrollToServices}
              className="text-gray-700 hover:text-blue-600 font-semibold transition-colors"
            >
              Services
            </button>
            <button
              onClick={scrollToPortal}
              className="text-gray-700 hover:text-blue-600 font-semibold transition-colors"
            >
              Portal Features
            </button>
            <Link href="/contact" className="text-gray-700 hover:text-blue-600 font-semibold transition-colors">
              Contact
            </Link>
          </nav>

          {/* Desktop Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            <Button variant="outline" className="btn-secondary bg-transparent" onClick={scrollToQuoteForm}>
              Get Quote
            </Button>
            <AuthButton className="btn-primary" />
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-gray-700 hover:text-blue-600 transition-colors"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-200/60">
            <nav className="flex flex-col space-y-4">
              <button
                onClick={scrollToServices}
                className="text-gray-700 hover:text-blue-600 font-semibold transition-colors text-left"
              >
                Services
              </button>
              <button
                onClick={scrollToPortal}
                className="text-gray-700 hover:text-blue-600 font-semibold transition-colors text-left"
              >
                Portal Features
              </button>
              <Link href="/contact" className="text-gray-700 hover:text-blue-600 font-semibold transition-colors">
                Contact
              </Link>
              <div className="flex flex-col space-y-2 pt-4">
                <Button variant="outline" className="btn-secondary bg-transparent" onClick={scrollToQuoteForm}>
                  Get Quote
                </Button>
                <AuthButton className="btn-primary w-full" />
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
