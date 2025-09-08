import { Card, CardContent } from "@/components/ui/card"
import { Star } from "lucide-react"

export function Testimonials() {
  const testimonials = [
    {
      name: "Premium Auto Dealership, Toronto",
      type: "Dealership",
      quote:
        "The customer portal makes managing our transport orders incredibly easy. Regular status updates and transparent pricing have transformed how we handle inventory moves.",
      rating: 5,
    },
    {
      name: "Sarah M., Vehicle Buyer",
      type: "Individual",
      quote:
        "Moving my car from Vancouver to Halifax was seamless. The status updates kept me informed every step of the way.",
      rating: 5,
    },
    {
      name: "Metro Motors, Calgary",
      type: "Dealership",
      quote:
        "Central Fleet's portal integration has streamlined our entire transport process. The progress tracking gives our customers confidence.",
      rating: 5,
    },
  ]

  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-2xl lg:text-3xl font-bold text-gray-900">What Our Customers Say</h2>
          <p className="text-base text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Trusted by dealerships and individuals across Canada
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <Card
              key={index}
              className="bg-white/80 backdrop-blur-sm border border-gray-100/60 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 rounded-lg shadow"
            >
              <CardContent className="p-8 rounded-md">
                <div className="flex items-center justify-center mb-6">
                  <div className="flex items-center space-x-1 bg-yellow-50 px-4 py-2 rounded-2xl">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="h-5 w-5 text-yellow-500 fill-current" />
                    ))}
                  </div>
                </div>

                <blockquote className="text-gray-700 mb-8 italic text-sm leading-relaxed text-center">
                  "{testimonial.quote}"
                </blockquote>

                <div className="border-t border-gray-100 pt-6 text-center">
                  <div className="font-bold text-gray-900 text-sm">{testimonial.name}</div>
                  <div className="text-blue-600 font-medium mt-1 text-sm">{testimonial.type}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
