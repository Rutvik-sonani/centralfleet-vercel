import { Card, CardContent } from "@/components/ui/card"
import { Car, Building2, Truck, Shield, Clock, Users } from "lucide-react"

export function TransportSolutions() {
  const services = [
    {
      icon: <Car className="h-8 w-8 text-blue-600" />,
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
      icon: <Building2 className="h-8 w-8 text-blue-600" />,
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
      icon: <Truck className="h-8 w-8 text-blue-600" />,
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
      icon: <Shield className="h-8 w-8 text-blue-600" />,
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
      icon: <Clock className="h-8 w-8 text-blue-600" />,
      title: "Express Delivery",
      description: "Expedited transport for time-sensitive shipments.",
      features: ["Priority scheduling", "Expedited routing", "Enhanced progress tracking", "Dedicated support team"],
    },
    {
      icon: <Users className="h-8 w-8 text-blue-600" />,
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
    <section className="py-24 bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-3xl font-bold text-gray-900">Comprehensive Transport Solutions</h2>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Professional vehicle transport services tailored to your needs
          </p>
        </div>

        <div className="space-y-6">
          {services.map((service, index) => (
            <Card
              key={index}
              className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 border border-gray-200"
            >
              <CardContent className="p-8">
                <div className="flex items-start space-x-6">
                  {/* Icon container */}
                  <div className="flex-shrink-0">
                    <div className="p-3 bg-blue-50 rounded-lg">{service.icon}</div>
                  </div>

                  {/* Content container - left aligned */}
                  <div className="flex-1 text-left">
                    <h3 className="text-xl font-bold text-gray-900 mb-3">{service.title}</h3>
                    <p className="text-gray-600 mb-4 leading-relaxed">{service.description}</p>

                    <ul className="space-y-2">
                      {service.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-start text-gray-700">
                          <div className="w-2 h-2 bg-blue-600 rounded-full mt-2.5 mr-3 flex-shrink-0"></div>
                          <span className="text-sm leading-relaxed">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
