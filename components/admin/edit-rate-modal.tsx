"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export interface EditRateModalRate {
  id: string
  base_price?: number
  basePrice?: number
  fuel_surcharge?: number
  fuelSurcharge?: number
  price?: number
  totalRate?: number
  route?: { from?: string; to?: string }
  vehicle_type?: string
  vehicleType?: string
}

interface EditRateModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  rate: EditRateModalRate | null
  onSaved?: () => void
}

export function EditRateModal({ open, onOpenChange, rate, onSaved }: EditRateModalProps) {
  const { toast } = useToast()
  const [basePrice, setBasePrice] = useState("")
  const [fuelSurcharge, setFuelSurcharge] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (open && rate) {
      setBasePrice(rate?.base_price != null ? String(rate.base_price) : (rate?.basePrice != null ? String(rate.basePrice) : ""))
      setFuelSurcharge(rate?.fuel_surcharge != null ? String(rate.fuel_surcharge) : (rate?.fuelSurcharge != null ? String(rate.fuelSurcharge) : ""))
    }
  }, [open, rate])

  const handleBaseChange = (value: string) => {
    setBasePrice(value)
  }
  const handleFuelChange = (value: string) => {
    setFuelSurcharge(value)
  }

  const currentBase = parseFloat(basePrice) || 0
  const currentFuel = parseFloat(fuelSurcharge) || 0
  const calculatedTotal = currentBase * (1 + currentFuel / 100)
  const calculatedTotalDisplay = calculatedTotal > 0 ? calculatedTotal.toFixed(2) : ""

  const handleSubmit = async () => {
    if (!rate?.id) return
    const b = parseFloat(basePrice)
    const f = parseFloat(fuelSurcharge)
    if (Number.isNaN(b) || b < 0) {
      toast({ title: "Invalid base price", variant: "destructive" })
      return
    }
    if (Number.isNaN(f) || f < 0) {
      toast({ title: "Invalid fuel surcharge %", variant: "destructive" })
      return
    }
    setIsSubmitting(true)
    try {
      const res = await fetch(`/api/admin/rates/${rate.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ basePrice: b, fuelSurcharge: f }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to update rate")
      toast({ title: "Rate updated", description: "Base price and fuel surcharge have been saved. Total was recalculated." })
      onOpenChange(false)
      onSaved?.()
    } catch (e) {
      toast({
        title: "Error",
        description: e instanceof Error ? e.message : "Failed to update rate",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const routeLabel = rate?.route
    ? `${rate.route.from ?? ""} → ${rate.route.to ?? ""}`.trim()
    : ""
  const vehicleLabel = rate?.vehicle_type ?? rate?.vehicleType ?? ""

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Rate</DialogTitle>
          <DialogDescription>
            Update base price and fuel surcharge. Total is calculated automatically.
            {routeLabel && (
              <span className="block mt-1 text-muted-foreground">
                {routeLabel}
                {vehicleLabel && ` · ${vehicleLabel}`}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="edit-base">Base Price ($)</Label>
            <Input
              id="edit-base"
              type="number"
              min={0}
              step={0.01}
              value={basePrice}
              onChange={(e) => handleBaseChange(e.target.value)}
              placeholder="e.g. 4950"
            />
          </div>
          <div>
            <Label htmlFor="edit-fuel">Fuel Surcharge (%)</Label>
            <Input
              id="edit-fuel"
              type="number"
              min={0}
              step={0.1}
              value={fuelSurcharge}
              onChange={(e) => handleFuelChange(e.target.value)}
              placeholder="e.g. 26"
            />
          </div>
          <div>
            <Label>Total ($) — calculated</Label>
            <div className="rounded-md border bg-muted/50 px-3 py-2 text-sm font-medium">
              {calculatedTotalDisplay ? `$${Number(calculatedTotalDisplay).toLocaleString()}` : "—"}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || !rate?.id}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
