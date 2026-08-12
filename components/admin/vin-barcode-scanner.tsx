"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Camera, ImageIcon, Loader2, ScanBarcode, X } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import {
  extractVinFromBarcodeText,
  isLiveCameraAvailable,
  VIN_BARCODE_FORMATS,
} from "@/lib/vin-barcode"

type BarcodeDetectorInstance = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue: string }>>
}

type BarcodeDetectorCtor = new (options?: {
  formats?: readonly string[]
}) => BarcodeDetectorInstance

interface VinBarcodeScannerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onVinDetected: (vin: string) => void
}

export function VinBarcodeScanner({
  open,
  onOpenChange,
  onVinDetected,
}: VinBarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const detectorRef = useRef<BarcodeDetectorInstance | null>(null)
  const rafRef = useRef<number | null>(null)
  const detectingRef = useRef(false)
  const handledRef = useRef(false)

  const fileInputCameraRef = useRef<HTMLInputElement>(null)
  const fileInputLibraryRef = useRef<HTMLInputElement>(null)

  const [cameraSupported, setCameraSupported] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string>("")

  const stopCamera = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    detectingRef.current = false
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraActive(false)
  }, [])

  const getDetector = useCallback(async (): Promise<BarcodeDetectorInstance> => {
    if (detectorRef.current) return detectorRef.current

    const { BarcodeDetector } = (await import("barcode-detector/ponyfill")) as {
      BarcodeDetector: BarcodeDetectorCtor
    }

    detectorRef.current = new BarcodeDetector({
      formats: [...VIN_BARCODE_FORMATS],
    })
    return detectorRef.current
  }, [])

  const finishWithVin = useCallback(
    (vin: string) => {
      if (handledRef.current) return
      handledRef.current = true
      stopCamera()
      setBusy(false)
      setStatus(`VIN detected: ${vin}`)
      onVinDetected(vin)
      onOpenChange(false)
    },
    [onOpenChange, onVinDetected, stopCamera],
  )

  const detectFromSource = useCallback(
    async (source: ImageBitmapSource) => {
      const detector = await getDetector()
      const barcodes = await detector.detect(source)
      for (const barcode of barcodes) {
        const vin = extractVinFromBarcodeText(barcode.rawValue)
        if (vin) return vin
      }
      return null
    },
    [getDetector],
  )

  const scanLoop = useCallback(async () => {
    const video = videoRef.current
    if (!video || video.readyState < 2 || detectingRef.current || handledRef.current) {
      if (!handledRef.current) {
        rafRef.current = requestAnimationFrame(() => {
          void scanLoop()
        })
      }
      return
    }

    detectingRef.current = true
    try {
      const vin = await detectFromSource(video)
      if (vin) {
        finishWithVin(vin)
        return
      }
    } catch {
      // Keep scanning; occasional frame failures are normal.
    } finally {
      detectingRef.current = false
    }

    if (!handledRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        void scanLoop()
      })
    }
  }, [detectFromSource, finishWithVin])

  const startCamera = useCallback(async () => {
    setCameraError(null)
    setStatus("")

    if (!isLiveCameraAvailable()) {
      setCameraSupported(false)
      setCameraError("Live camera needs HTTPS or localhost")
      return
    }

    try {
      setBusy(true)
      await getDetector()
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })
      streamRef.current = stream
      const video = videoRef.current
      if (!video) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      video.srcObject = stream
      await video.play()
      setCameraActive(true)
      setStatus("Point the camera at the VIN barcode")
      handledRef.current = false
      rafRef.current = requestAnimationFrame(() => {
        void scanLoop()
      })
    } catch (err) {
      console.error("Camera start failed:", err)
      stopCamera()
      setCameraError(
        err instanceof Error && /Permission|NotAllowed/i.test(err.message)
          ? "Camera permission denied. Use Take photo or Choose from library."
          : "Could not start live camera. Use Take photo or Choose from library.",
      )
    } finally {
      setBusy(false)
    }
  }, [getDetector, scanLoop, stopCamera])

  const handleImageFile = useCallback(
    async (file: File | undefined) => {
      if (!file || handledRef.current) return

      setBusy(true)
      setStatus("Reading barcode…")
      setCameraError(null)

      try {
        stopCamera()
        const bitmap = await createImageBitmap(file)
        try {
          const vin = await detectFromSource(bitmap)
          if (vin) {
            finishWithVin(vin)
            return
          }
          setStatus("")
          setCameraError(
            "No VIN barcode found in that image. Try a clearer photo of the VIN barcode.",
          )
        } finally {
          bitmap.close()
        }
      } catch (err) {
        console.error("Image barcode detect failed:", err)
        setCameraError("Could not read that image. Please try again.")
      } finally {
        setBusy(false)
        if (fileInputCameraRef.current) fileInputCameraRef.current.value = ""
        if (fileInputLibraryRef.current) fileInputLibraryRef.current.value = ""
      }
    },
    [detectFromSource, finishWithVin, stopCamera],
  )

  useEffect(() => {
    if (!open) {
      stopCamera()
      setBusy(false)
      setStatus("")
      setCameraError(null)
      handledRef.current = false
      return
    }

    let cancelled = false
    const supported = isLiveCameraAvailable()
    setCameraSupported(supported)
    handledRef.current = false

    if (!supported) {
      setCameraError("Live camera needs HTTPS or localhost")
      setStatus("Use Take photo or Choose from library")
      return () => {
        cancelled = true
        stopCamera()
      }
    }

    void (async () => {
      if (cancelled) return
      await startCamera()
    })()

    return () => {
      cancelled = true
      stopCamera()
    }
    // Intentionally only re-run when dialog opens/closes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-w-lg p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-4 pt-4 pb-2 sm:px-6 sm:pt-6">
          <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
            <ScanBarcode className="h-5 w-5" />
            Scan VIN barcode
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Scan the vehicle VIN barcode to auto-fill and decode vehicle details.
          </DialogDescription>
        </DialogHeader>

        <div className="px-4 sm:px-6 pb-4 space-y-3">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-black">
            <video
              ref={videoRef}
              className={`h-full w-full object-cover ${cameraActive ? "block" : "hidden"}`}
              playsInline
              muted
              autoPlay
            />
            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center text-white/90">
                <Camera className="h-10 w-10 opacity-70" />
                <p className="text-sm">
                  {busy
                    ? "Preparing scanner…"
                    : cameraSupported
                      ? "Starting camera…"
                      : "Live camera unavailable"}
                </p>
              </div>
            )}
            {cameraActive && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-24 w-[85%] max-w-sm rounded border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
              </div>
            )}
          </div>

          {status && (
            <p className="text-xs text-gray-600 flex items-center gap-1.5">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {status}
            </p>
          )}

          {cameraError && (
            <div
              className={`rounded-md border px-3 py-2 text-xs ${
                cameraError.includes("HTTPS") || cameraError.includes("permission")
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {cameraError}
              {(cameraError.includes("HTTPS") || cameraError.includes("library")) && (
                <p className="mt-1 font-medium">
                  On mobile: tap Take photo to capture the barcode.
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              type="button"
              variant="default"
              disabled={busy}
              onClick={() => fileInputCameraRef.current?.click()}
              className={
                !cameraSupported || cameraError?.includes("HTTPS")
                  ? "ring-2 ring-offset-1 ring-amber-400"
                  : ""
              }
            >
              <Camera className="h-4 w-4 mr-2" />
              Take photo
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => fileInputLibraryRef.current?.click()}
            >
              <ImageIcon className="h-4 w-4 mr-2" />
              Choose from library
            </Button>
          </div>

          {cameraSupported && !cameraActive && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => void startCamera()}
              className="w-full"
            >
              Retry live camera
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => {
              stopCamera()
              onOpenChange(false)
            }}
            className="w-full text-gray-500"
          >
            <X className="h-4 w-4 mr-1" />
            Cancel
          </Button>
        </div>

        {/* Separate inputs: camera vs library — avoids capture attribute toggling bugs */}
        <input
          ref={fileInputCameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => void handleImageFile(e.target.files?.[0])}
        />
        <input
          ref={fileInputLibraryRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void handleImageFile(e.target.files?.[0])}
        />
      </DialogContent>
    </Dialog>
  )
}

interface VinScanButtonProps {
  onVinDetected: (vin: string) => void
  disabled?: boolean
  className?: string
}

export function VinScanButton({ onVinDetected, disabled, className }: VinScanButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={
          className ??
          "ring-offset-background focus-visible:outline-hidden focus-visible:ring-ring inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border-input bg-background hover:bg-accent hover:text-accent-foreground border h-9 rounded-md px-3"
        }
        title="Scan VIN barcode"
        aria-label="Scan VIN barcode"
      >
        <ScanBarcode className="h-4 w-4" />
        <span className="hidden sm:inline">Scan</span>
      </button>
      <VinBarcodeScanner
        open={open}
        onOpenChange={setOpen}
        onVinDetected={onVinDetected}
      />
    </>
  )
}
