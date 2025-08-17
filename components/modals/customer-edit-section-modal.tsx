import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Edit3, Loader2 } from "lucide-react"

interface CustomerEditSectionModalProps {
  isOpen: boolean
  onClose: () => void
  section: 'info' | 'billing' | 'notes' | 'carriers' | null
  customerData: any
  onSave: (section: string, data: any) => void
}

export default function CustomerEditSectionModal({ isOpen, onClose, section, customerData, onSave }: CustomerEditSectionModalProps) {
  const [form, setForm] = useState<any>({})
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (section && customerData) {
      switch (section) {
        case 'info':
          setForm({
            first_name: customerData.first_name || '',
            last_name: customerData.last_name || '',
            email: customerData.email || '',
            phone: customerData.phone || '',
            company: customerData.company || '',
            customer_type: customerData.customer_type || 'individual'
          })
          break
        case 'billing':
          setForm({
            billing_email: customerData.billing_email || '',
            credit_limit: customerData.credit_limit || '',
            payment_method: customerData.payment_method || '',
            billing_address: customerData.billing_address || '',
            billing_city: customerData.billing_city || '',
            billing_state: customerData.billing_state || '',
            billing_zip: customerData.billing_zip || ''
          })
          break
        case 'notes':
          setForm({
            notes: customerData.notes || '',
            internal_notes: customerData.internal_notes || ''
          })
          break
        case 'carriers':
          setForm({
            preferredCarriers: customerData.preferredCarriers || []
          })
          break
      }
    }
  }, [section, customerData])

  const handleSave = async () => {
    if (!section) return
    
    setIsSaving(true)
    
    try {
      await onSave(section, form)
      onClose()
    } catch (error) {
      console.error('Error saving customer data:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const getSectionTitle = () => {
    switch (section) {
      case 'info': return 'Edit Customer Information'
      case 'billing': return 'Edit Billing Information'
      case 'notes': return 'Edit Notes'
      case 'carriers': return 'Edit Preferred Carriers'
      default: return 'Edit Customer'
    }
  }

  const renderFormFields = () => {
    switch (section) {
      case 'info':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="first_name">First Name *</Label>
                <Input
                  id="first_name"
                  value={form.first_name || ''}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  placeholder="Enter first name"
                />
              </div>
              <div>
                <Label htmlFor="last_name">Last Name *</Label>
                <Input
                  id="last_name"
                  value={form.last_name || ''}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  placeholder="Enter last name"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Enter email address"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={form.phone || ''}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="(555) 123-4567"
                />
              </div>
              <div>
                <Label htmlFor="company">Company</Label>
                <Input
                  id="company"
                  value={form.company || ''}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="Company name"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="customer_type">Customer Type</Label>
              <Select 
                value={form.customer_type || 'individual'} 
                onValueChange={(value) => setForm({ ...form, customer_type: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select customer type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Individual</SelectItem>
                  <SelectItem value="business">Business</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )

      case 'billing':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="billing_email">Billing Email</Label>
              <Input
                id="billing_email"
                type="email"
                value={form.billing_email || ''}
                onChange={(e) => setForm({ ...form, billing_email: e.target.value })}
                placeholder="billing@company.com"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="credit_limit">Credit Limit</Label>
                <Input
                  id="credit_limit"
                  type="number"
                  value={form.credit_limit || ''}
                  onChange={(e) => setForm({ ...form, credit_limit: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="payment_method">Payment Method</Label>
                <Select 
                  value={form.payment_method || ''} 
                  onValueChange={(value) => setForm({ ...form, payment_method: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="credit_card">Credit Card</SelectItem>
                    <SelectItem value="debit_card">Debit Card</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="check">Check</SelectItem>
                    <SelectItem value="net_terms">Net Terms</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="billing_address">Billing Address</Label>
              <Textarea
                id="billing_address"
                value={form.billing_address || ''}
                onChange={(e) => setForm({ ...form, billing_address: e.target.value })}
                placeholder="Enter billing address"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="billing_city">City</Label>
                <Input
                  id="billing_city"
                  value={form.billing_city || ''}
                  onChange={(e) => setForm({ ...form, billing_city: e.target.value })}
                  placeholder="City"
                />
              </div>
              <div>
                <Label htmlFor="billing_state">State</Label>
                <Input
                  id="billing_state"
                  value={form.billing_state || ''}
                  onChange={(e) => setForm({ ...form, billing_state: e.target.value })}
                  placeholder="State"
                />
              </div>
              <div>
                <Label htmlFor="billing_zip">ZIP Code</Label>
                <Input
                  id="billing_zip"
                  value={form.billing_zip || ''}
                  onChange={(e) => setForm({ ...form, billing_zip: e.target.value })}
                  placeholder="ZIP"
                />
              </div>
            </div>
          </div>
        )

      case 'notes':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="notes">Customer Notes</Label>
              <Textarea
                id="notes"
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Enter customer notes..."
                rows={4}
              />
            </div>

            <div>
              <Label htmlFor="internal_notes">Internal Notes (Private)</Label>
              <Textarea
                id="internal_notes"
                value={form.internal_notes || ''}
                onChange={(e) => setForm({ ...form, internal_notes: e.target.value })}
                placeholder="Enter internal notes (not visible to customer)..."
                rows={4}
              />
            </div>
          </div>
        )

      case 'carriers':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="carriers">Preferred Carriers</Label>
              <div className="space-y-2">
                {form.preferredCarriers?.map((carrier: string, index: number) => (
                  <div key={index} className="flex items-center space-x-2">
                    <Input
                      value={carrier}
                      onChange={(e) => {
                        const updatedCarriers = [...(form.preferredCarriers || [])]
                        updatedCarriers[index] = e.target.value
                        setForm({ ...form, preferredCarriers: updatedCarriers })
                      }}
                      placeholder="Enter carrier name"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const updatedCarriers = form.preferredCarriers?.filter((_: string, i: number) => i !== index)
                        setForm({ ...form, preferredCarriers: updatedCarriers })
                      }}
                      className="text-red-600 hover:text-red-700"
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const updatedCarriers = [...(form.preferredCarriers || []), '']
                    setForm({ ...form, preferredCarriers: updatedCarriers })
                  }}
                >
                  Add Carrier
                </Button>
              </div>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  if (!section) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Edit3 className="h-5 w-5 mr-2" />
            {getSectionTitle()}
          </DialogTitle>
        </DialogHeader>
        
        {renderFormFields()}

        <div className="flex justify-end space-x-3 pt-4">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700" disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}