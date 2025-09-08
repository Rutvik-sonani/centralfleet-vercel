import { Truck, Users, MapPin, Star } from "lucide-react"

export function Stats() {
  const stats = [
    {
      icon: <Truck className="h-8 w-8 text-blue-600" />,
      number: "50,000+",
      label: "Vehicles Transported",
    },
    {
      icon: <Users className="h-8 w-8 text-blue-600" />,
      number: "2,500+",
      label: "Happy Customers",
    },
    {
      icon: <MapPin className="h-8 w-8 text-blue-600" />,
      number: "All 10",
      label: "Provinces Covered",
    },
    {
      icon: <Star className="h-8 w-8 text-blue-600" />,
      number: "4.9/5",
      label: "Customer Rating",
    },
  ]

  return (
    <section className="py-16 bg-white border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-xl lg:text-2xl font-bold text-gray-900 mb-2">Trusted by Thousands Across Canada</h2>
          <p className="text-sm text-gray-600">Our track record speaks for itself</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-0">
          {stats.map((stat, index) => (
            <div
              key={index}
              className={`text-center px-6 py-7 my-0 ${index < stats.length - 1 ? "border-r border-gray-200" : ""}`}
            >
              <div className="flex justify-center mb-6">{stat.icon}</div>
              <div className="font-bold text-gray-900 mb-2 text-xl">{stat.number}</div>
              <div className="text-sm text-gray-600 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
