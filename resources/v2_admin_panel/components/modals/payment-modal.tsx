"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog"
import { Phone, Mail, CreditCard, Shield, X } from "lucide-react"

interface PaymentModalProps {
  isOpen: boolean
  onClose: () => void
  invoice: { id: string; amount: number } | null
}

export default function PaymentModal({ isOpen, onClose, invoice }: PaymentModalProps) {
  if (!invoice) return null

  const { id: invoiceId, amount } = invoice

  const handleCallNow = () => {
    window.location.href = "tel:+15145563597"
  }

  const handleEmailBilling = () => {
    window.location.href = `mailto:billing@centralfleet.ca?subject=Payment for Invoice ${invoiceId}&body=Hello,%0D%0A%0D%0AI would like to process payment for Invoice ${invoiceId} in the amount of $${amount.toLocaleString()}.%0D%0A%0D%0APlease contact me to arrange payment.%0D%0A%0D%0AThank you.`
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md w-[95vw]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold text-gray-900">Secure Payment</DialogTitle>
              <p className="text-gray-600 mt-1">Invoice: {invoiceId}</p>
            </div>
            <DialogClose className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          {/* Amount Due */}
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">Amount Due</p>
                <p className="text-3xl font-bold text-gray-900">${amount.toLocaleString()}</p>
              </div>
            </CardContent>
          </Card>

          {/* Rest of the component remains the same */}
          <div className="flex items-center justify-center space-x-2 text-green-600">
            <Shield className="h-5 w-5" />
            <span className="text-sm font-medium">Secure Payment Processing</span>
          </div>

          <Card>
            <CardContent className="p-6 text-center">
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h3 className="font-semibold text-blue-900 mb-2">Online Payment Coming Soon!</h3>
                  <p className="text-sm text-blue-800">
                    We're working on secure online payment processing. For now, please use one of the options below to
                    process your payment.
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-gray-900">Payment Options:</h4>

                  <div className="text-left space-y-2">
                    <div className="flex items-start space-x-3">
                      <Phone className="h-4 w-4 text-green-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Call to Pay</p>
                        <p className="text-xs text-gray-600">Speak with our billing team</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <Mail className="h-4 w-4 text-blue-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Email Request</p>
                        <p className="text-xs text-gray-600">Send payment request via email</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <CreditCard className="h-4 w-4 text-purple-600 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">Wire Transfer</p>
                        <p className="text-xs text-gray-600">Bank details provided via phone/email</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
            <Button onClick={handleCallNow} className="w-full bg-green-600 hover:bg-green-700">
              <Phone className="h-4 w-4 mr-2" />
              Call Now: (514) 556-3597
            </Button>

            <Button onClick={handleEmailBilling} variant="outline" className="w-full">
              <Mail className="h-4 w-4 mr-2" />
              Email Billing Department
            </Button>
          </div>

          <div className="text-center text-xs text-gray-500">
            <p>Business Hours: Monday - Friday, 8:00 AM - 6:00 PM EST</p>
            <p>Emergency Support: Available 24/7</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
