import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MapPin, Phone, Mail, Clock } from "lucide-react"

export function Footer() {
  return (
    <footer id="contact" className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Company Info */}
          <div className="space-y-6">
            <div className="text-3xl font-bold">Central Fleet</div>
            <p className="text-gray-300 leading-relaxed text-lg">
              Canada's premier auto transport solution with complete shipment visibility and transparent pricing.
            </p>
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <div className="p-2 bg-blue-600/20 rounded-md">
                  <Phone className="h-5 w-5 text-blue-400" />
                </div>
                <span className="text-gray-300 text-lg">(514) 556-3597</span>
              </div>
              <div className="flex items-center space-x-4">
                <div className="p-2 bg-blue-600/20 rounded-md">
                  <Mail className="h-5 w-5 text-blue-400" />
                </div>
                <span className="text-gray-300 text-lg">info@centralfleet.ca</span>
              </div>
              <div className="flex items-center space-x-4">
                <div className="p-2 bg-blue-600/20 rounded-md">
                  <MapPin className="h-5 w-5 text-blue-400" />
                </div>
                <span className="text-gray-300 text-lg">Nationwide Coverage</span>
              </div>
            </div>
          </div>

          {/* Services */}
          <div className="space-y-6">
            <h3 className="text-xl font-bold">Services</h3>
            <ul className="space-y-3">
              <li>
                <Link href="#services" className="text-gray-300 hover:text-white transition-colors text-lg">
                  Personal Car Shipping
                </Link>
              </li>
              <li>
                <Link href="#services" className="text-gray-300 hover:text-white transition-colors text-lg">
                  Dealership Services
                </Link>
              </li>
              <li>
                <Link href="#services" className="text-gray-300 hover:text-white transition-colors text-lg">
                  Commercial Fleet
                </Link>
              </li>
              <li>
                <Link href="#services" className="text-gray-300 hover:text-white transition-colors text-lg">
                  Luxury & Exotic
                </Link>
              </li>
              <li>
                <Link href="#services" className="text-gray-300 hover:text-white transition-colors text-lg">
                  Express Delivery
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="space-y-6">
            <h3 className="text-xl font-bold">Support</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/login" className="text-gray-300 hover:text-white transition-colors text-lg">
                  Customer Portal
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-gray-300 hover:text-white transition-colors text-lg">
                  Track Shipment
                </Link>
              </li>
              <li>
                <Link href="/quote" className="text-gray-300 hover:text-white transition-colors text-lg">
                  Get Quote
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-gray-300 hover:text-white transition-colors text-lg">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-gray-300 hover:text-white transition-colors text-lg">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="space-y-6">
            <h3 className="text-xl font-bold">Stay Updated</h3>
            <p className="text-gray-300 leading-relaxed text-lg">
              Get transport tips and company updates delivered to your inbox.
            </p>
            <div className="space-y-4">
              <Input
                type="email"
                placeholder="Enter your email"
                className="bg-gray-800/50 border-gray-700 text-white placeholder-gray-400 h-12 rounded-lg"
              />
              <Button className="w-full bg-blue-600 hover:bg-blue-700 h-12 font-bold rounded-lg">Subscribe</Button>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-16 pt-12">
          <div className="flex items-center justify-center space-x-3 mb-12">
            <div className="p-2 bg-blue-600/20 rounded-md">
              <Clock className="h-6 w-6 text-blue-400" />
            </div>
            <span className="text-gray-300 text-lg font-medium">
              Business Hours: Monday - Friday 8:00 AM - 6:00 PM EST
            </span>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-12">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="text-gray-400 text-lg">© 2024 Central Fleet. All rights reserved.</div>
            <div className="flex space-x-8">
              <Link href="#" className="text-gray-400 hover:text-white text-lg transition-colors">
                Privacy Policy
              </Link>
              <Link href="#" className="text-gray-400 hover:text-white text-lg transition-colors">
                Terms of Service
              </Link>
              <Link href="#" className="text-gray-400 hover:text-white text-lg transition-colors">
                Cookie Policy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
