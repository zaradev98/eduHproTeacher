import { useState, useEffect, useRef } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { X, QrCode, CheckCircle, AlertCircle, Camera, RefreshCw } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface QRScannerProps {
  isOpen: boolean
  onClose: () => void
  onScan: (data: string) => void
}

export default function QRScanner({ isOpen, onClose, onScan }: QRScannerProps) {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (isOpen && !scannerRef.current) {
      initScanner()
    }

    return () => {
      stopScanner()
    }
  }, [isOpen])

  const initScanner = async () => {
    try {
      setError(null)
      setIsScanning(true)

      const scanner = new Html5Qrcode('qr-reader')
      scannerRef.current = scanner

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText) => {
          handleScan(decodedText)
        },
        () => {
          // Ignore errors while scanning
        }
      )
    } catch (err) {
      console.error('Scanner error:', err)
      setError('Kamerani ishga tushirib bo\'lmadi. Iltimos, ruxsat bering.')
      setIsScanning(false)
    }
  }

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop()
        scannerRef.current.clear()
      } catch (err) {
        console.error('Error stopping scanner:', err)
      }
      scannerRef.current = null
    }
    setIsScanning(false)
  }

  const handleScan = async (data: string) => {
    // Haptic feedback
    window.Telegram?.WebApp.HapticFeedback.notificationOccurred('success')
    
    setSuccess('QR kod muvaffaqiyatli skanerlandi!')
    
    // Stop scanning
    await stopScanner()
    
    // Callback
    onScan(data)
    
    // Auto close after success
    setTimeout(() => {
      setSuccess(null)
      onClose()
    }, 1500)
  }

  const handleRetry = () => {
    setError(null)
    setSuccess(null)
    initScanner()
  }

  const handleClose = () => {
    stopScanner()
    setError(null)
    setSuccess(null)
    onClose()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-dark-950/90 backdrop-blur-md"
            onClick={handleClose}
          />

          {/* Scanner Modal */}
          <motion.div
            ref={containerRef}
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="relative w-full max-w-sm glass-card p-4 z-10"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-primary-500/20">
                  <QrCode size={20} className="text-primary-400" />
                </div>
                <h3 className="font-semibold text-lg">QR Skaner</h3>
              </div>
              <button
                onClick={handleClose}
                className="p-2 rounded-xl bg-dark-700/50 hover:bg-dark-600/50 transition-colors"
              >
                <X size={20} className="text-dark-400" />
              </button>
            </div>

            {/* Scanner View */}
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-dark-900">
              {/* QR Reader */}
              <div 
                id="qr-reader" 
                className="w-full h-full"
                style={{ display: isScanning && !error ? 'block' : 'none' }}
              />

              {/* Scanning overlay */}
              {isScanning && !error && !success && (
                <div className="absolute inset-0 pointer-events-none">
                  {/* Corner markers */}
                  <div className="absolute top-8 left-8 w-12 h-12 border-l-4 border-t-4 border-primary-400 rounded-tl-xl" />
                  <div className="absolute top-8 right-8 w-12 h-12 border-r-4 border-t-4 border-primary-400 rounded-tr-xl" />
                  <div className="absolute bottom-8 left-8 w-12 h-12 border-l-4 border-b-4 border-primary-400 rounded-bl-xl" />
                  <div className="absolute bottom-8 right-8 w-12 h-12 border-r-4 border-b-4 border-primary-400 rounded-br-xl" />
                  
                  {/* Scanning line animation */}
                  <motion.div
                    animate={{ y: [0, 220, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute left-8 right-8 top-8 h-0.5 bg-gradient-to-r from-transparent via-primary-400 to-transparent shadow-glow"
                  />
                </div>
              )}

              {/* Error State */}
              {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                  <div className="p-4 rounded-full bg-danger-500/20 mb-4">
                    <AlertCircle size={40} className="text-danger-400" />
                  </div>
                  <p className="text-dark-300 text-sm mb-4">{error}</p>
                  <button
                    onClick={handleRetry}
                    className="flex items-center gap-2 btn-ghost text-sm"
                  >
                    <RefreshCw size={16} />
                    Qayta urinish
                  </button>
                </div>
              )}

              {/* Success State */}
              {success && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-dark-900/90">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="p-4 rounded-full bg-success-500/20 mb-4"
                  >
                    <CheckCircle size={40} className="text-success-400" />
                  </motion.div>
                  <p className="text-success-300 font-medium">{success}</p>
                </div>
              )}

              {/* Initial/Loading State */}
              {!isScanning && !error && !success && (
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="p-4 rounded-full bg-primary-500/20 mb-4"
                  >
                    <Camera size={32} className="text-primary-400" />
                  </motion.div>
                  <p className="text-dark-400 text-sm">Kamera ishga tushmoqda...</p>
                </div>
              )}
            </div>

            {/* Instructions */}
            <p className="text-center text-dark-400 text-xs mt-4">
              O'quvchining QR kodini kamera oldiga tutib turing
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
