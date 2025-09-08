import { Card, CardContent } from "@/components/ui/card"
import { Car, Building2, Truck, Shield, Clock, Users } from "lucide-react"

export function Services() {
  const services = [
    {
      icon: <Car className="h-6 w-6 text-blue-600" />,
      title: "Personal Car Shipping",
      description: "Safe, reliable transport for your personal vehicle with full insurance coverage.",
      features: [
        "Door-to-door service",
        "Progress tracking via customer portal",
        "Full insurance coverage",
        "Regular status updates",
      ],
    },
    {
      icon: <Building2 className="h-6 w-6 text-blue-600" />,
      title: "Dealership Services",
      description: "Streamlined fleet transport solutions for automotive dealerships.",
      features: [
        "Customer portal access for order management",
        "Shipment status tracking and updates",
        "Volume pricing and flexible scheduling",
        "Direct communication with operations team",
      ],
    },
    {
      icon: <Truck className="h-6 w-6 text-blue-600" />,
      title: "Commercial Fleet",
      description: "Large-scale vehicle transport for commercial operations and auctions.",
      features: [
        "Multi-vehicle coordination",
        "Auction pickup services",
        "Fleet management portal",
        "Priority scheduling",
      ],
    },
    {
      icon: <Shield className="h-6 w-6 text-blue-600" />,
      title: "Luxury & Exotic",
      description: "Specialized handling for high-value and exotic vehicles.",
      features: [
        "Enclosed transport options",
        "White-glove service",
        "Enhanced insurance coverage",
        "Dedicated handling team",
      ],
    },
    {
      icon: <Clock className="h-6 w-6 text-blue-600" />,
      title: "Express Delivery",
      description: "Expedited transport for time-sensitive shipments.",
      features: ["Priority scheduling", "Expedited routing", "Enhanced progress tracking", "Dedicated support team"],
    },
    {
      icon: <Users className="h-6 w-6 text-blue-600" />,
      title: "Corporate Solutions",
      description: "Tailored transport programs for corporate vehicle programs.",
      features: [
        "Custom pricing structures",
        "Dedicated account management",
        "Integrated reporting",
        "Flexible billing options",
      ],
    },
  ]

  return (
    <section id="services" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-900">Comprehensive Transport Solutions</h2>
          <p className="text-base text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Professional vehicle transport services tailored to your needs
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, index) => (
            <Card
              key={index}
              className="bg-white border border-gray-200 shadow-sm rounded-xl hover:shadow-md transition-shadow duration-300"
            >
              <CardContent className="p-6">
                <div className="space-y-4">
                  {/* Icon and title row */}
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">{service.icon}</div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-gray-900">{service.title}</h3>
                    </div>
                  </div>

                  {/* Description aligned with icon */}
                  <p className="text-gray-500 leading-relaxed">{service.description}</p>

                  {/* Bullet points aligned with icon */}
                  <ul className="space-y-2">
                    {service.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start text-gray-600">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                        <span className="leading-relaxed text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
