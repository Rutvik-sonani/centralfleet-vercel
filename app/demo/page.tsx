import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Monitor, FileText, Bell, MessageSquare, BarChart3, Shield, ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="flex items-center space-x-2 text-blue-600 hover:text-blue-700">
              <ArrowLeft className="h-5 w-5" />
              <span className="font-medium">Back to Home</span>
            </Link>
            <div className="text-2xl font-bold gradient-text">Central Fleet</div>
            <Link href="/login">
              <Button className="btn-primary">Customer Login</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl lg:text-6xl font-bold text-gray-900 mb-6">
            Portal Features & <span className="gradient-text">Benefits</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            See how Central Fleet's customer portal transforms your transport management with complete visibility and
            control over all your vehicle shipments.
          </p>
        </div>
      </section>

      {/* Features Overview */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Comprehensive Digital Platform for Dealerships
          </h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: <FileText className="h-8 w-8 text-blue-600" />,
                title: "Quote Management",
                description: "Request and track quotes online with instant access to pricing history and quote status",
                benefits: ["Faster quotes", "No phone calls needed", "Quote history"],
              },
              {
                icon: <Monitor className="h-8 w-8 text-blue-600" />,
                title: "Order Tracking",
                description: "Monitor shipment progress with status updates at every milestone",
                benefits: ["Real-time visibility", "Proactive updates", "Delivery coordination"],
              },
              {
                icon: <BarChart3 className="h-8 w-8 text-blue-600" />,
                title: "Invoice Access",
                description: "View, download, and manage all invoices in one secure location",
                benefits: ["Paperless billing", "Payment tracking", "Accounting integration"],
              },
              {
                icon: <MessageSquare className="h-8 w-8 text-blue-600" />,
                title: "Communication Hub",
                description: "Direct messaging with our operations team for real-time support",
                benefits: ["Centralized communication", "Faster response", "Issue resolution"],
              },
              {
                icon: <Bell className="h-8 w-8 text-blue-600" />,
                title: "Dashboard Overview",
                description: "Complete overview of all shipments, quotes, and account activity",
                benefits: ["At-a-glance status", "Performance metrics", "Business insights"],
              },
              {
                icon: <Shield className="h-8 w-8 text-blue-600" />,
                title: "Secure Access",
                description: "Protected portal with role-based permissions for your team",
                benefits: ["Team collaboration", "Secure data", "Access control"],
              },
            ].map((feature, index) => (
              <Card key={index} className="card shadow-strong hover:shadow-xl transition-shadow">
                <CardHeader>
                  <div className="flex items-center space-x-3 mb-2">
                    {feature.icon}
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 mb-4">{feature.description}</p>
                  <div className="space-y-1">
                    {feature.benefits.map((benefit, idx) => (
                      <div key={idx} className="flex items-center space-x-2 text-sm text-green-700">
                        <div className="w-1.5 h-1.5 bg-green-600 rounded-full"></div>
                        <span>{benefit}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-16 bg-gradient-to-r from-blue-600 to-indigo-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Ready to Streamline Your Transport Operations?</h2>
          <p className="text-xl text-blue-100 mb-8">
            Portal access is automatically provided when you complete your first shipment with Central Fleet
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button className="bg-white text-blue-600 hover:bg-gray-100 text-lg px-8 py-4" asChild>
              <Link href="/">Get Your First Quote</Link>
            </Button>
            <Button
              variant="outline"
              className="border-white text-white hover:bg-white hover:text-blue-600 text-lg px-8 py-4 bg-transparent"
              asChild
            >
              <Link href="#contact">Contact Us About Portal Access</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
