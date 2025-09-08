import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Monitor, FileText, Bell, MessageSquare, BarChart3, Shield, Clock, CheckCircle } from "lucide-react"
import Link from "next/link"

export function CustomerPortal() {
  const features = [
    {
      icon: <FileText className="h-5 w-5 text-blue-600" />,
      title: "Quote Management",
      description: "Request and track quotes online",
    },
    {
      icon: <Monitor className="h-5 w-5 text-blue-600" />,
      title: "Order Tracking",
      description: "Monitor shipment progress and status updates",
    },
    {
      icon: <Bell className="h-5 w-5 text-blue-600" />,
      title: "Status Updates",
      description: "Receive notifications on shipment milestones",
    },
    {
      icon: <BarChart3 className="h-5 w-5 text-blue-600" />,
      title: "Invoice Access",
      description: "View and download all invoices",
    },
    {
      icon: <MessageSquare className="h-5 w-5 text-blue-600" />,
      title: "Communication Hub",
      description: "Direct messaging with operations team",
    },
    {
      icon: <Shield className="h-5 w-5 text-blue-600" />,
      title: "Secure Access",
      description: "Protected portal with role-based permissions",
    },
  ]

  return (
    <section id="portal" className="py-24 bg-gray-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          {/* Left Column - Content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <h2 className="text-3xl font-bold text-gray-900 lg:text-3xl">Advanced Customer Portal</h2>
              <p className="text-base text-gray-600 leading-relaxed">
                Complete visibility and control over your vehicle transport with our comprehensive digital platform.
              </p>
              <Link
                href="/demo"
                className="inline-flex items-center text-blue-600 hover:text-blue-700 font-medium text-base group"
              >
                Learn More
                <svg
                  className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="flex items-start space-x-3 p-4 bg-white/70 border border-gray-100/60 hover:bg-white/90 transition-all duration-200 rounded-lg"
                >
                  <div className="flex-shrink-0 mt-0.5 p-1.5 bg-blue-50 rounded-lg">{feature.icon}</div>
                  <div>
                    <h3 className="font-bold text-gray-900 mb-1 text-sm">{feature.title}</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column - Portal Preview */}
          <div className="lg:pl-8">
            <Card className="bg-white/90 backdrop-blur-sm border border-gray-200/60 shadow-lg rounded-lg">
              <CardHeader className="bg-gradient-to-r from-blue-50/60 to-indigo-50/60 rounded-t-2xl p-6">
                <CardTitle className="text-center text-lg font-bold text-gray-900">Customer Portal Dashboard</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between py-2">
                      <span className="font-medium text-gray-900 text-sm">Order #CF-2024-001</span>
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                        In Transit
                      </span>
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <span className="font-medium text-gray-900 text-sm">Order #CF-2024-002</span>
                      <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                        Delivered
                      </span>
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <span className="font-medium text-gray-900 text-sm">Quote #CF-Q-2024-003</span>
                      <span className="px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-medium">
                        Quote Ready
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-gray-200/80 pt-4">
                    <div className="text-gray-700 mb-3 font-semibold text-sm">Recent Activity</div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span className="text-gray-900 text-sm">Vehicle picked up</span>
                        </div>
                        <span className="text-gray-500 text-xs">2 hours ago</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Clock className="h-4 w-4 text-blue-600" />
                          <span className="text-gray-900 text-sm">Quote approved</span>
                        </div>
                        <span className="text-gray-500 text-xs">1 day ago</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  )
}
