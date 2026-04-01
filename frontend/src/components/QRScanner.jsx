// ============================================================
// QR SCANNER — Camera-based QR code scanner component
// ============================================================
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X, AlertCircle } from 'lucide-react';

const QRScanner = ({ onScan, onClose }) => {
  const scannerRef = useRef(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    // Small delay to let modal animate in before starting camera
    const timer = setTimeout(() => {
      startScanner();
    }, 500);

    return () => {
      clearTimeout(timer);
      stopScanner();
    };
  }, []);

  const startScanner = async () => {
    try {
      scannerRef.current = new Html5Qrcode('qr-reader');
      await scannerRef.current.start(
        { facingMode: 'environment' },  // Use back camera
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          // Success: stop scanner and call parent callback
          stopScanner();
          onScan(decodedText);
        },
        (err) => {
          // Ignore QR not found errors (they happen constantly)
        }
      );
      setScanning(true);
    } catch (err) {
      setError(`Camera access denied. Please allow camera permissions and try again.`);
    }
  };

  const stopScanner = () => {
    if (scannerRef.current && scanning) {
      scannerRef.current.stop().catch(() => {});
      setScanning(false);
    }
  };

  const handleClose = () => {
    stopScanner();
    onClose();
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="glass rounded-3xl border border-white/10 w-full max-w-sm overflow-hidden"
        initial={{ scale: 0.85, y: 40 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-500/20 flex items-center justify-center">
              <Camera size={18} className="text-brand-400" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-white">Scan QR Code</h3>
              <p className="text-xs text-gray-400">Point camera at QR code</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scanner area */}
        <div className="p-6">
          {error ? (
            <motion.div
              className="flex flex-col items-center gap-4 py-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
                <AlertCircle size={28} className="text-red-400" />
              </div>
              <p className="text-red-300 text-sm text-center">{error}</p>
              <button
                onClick={startScanner}
                className="px-6 py-2.5 bg-brand-500 text-white rounded-xl text-sm font-medium hover:bg-brand-600 transition-all"
              >
                Try Again
              </button>
            </motion.div>
          ) : (
            <>
              {/* Viewfinder overlay */}
              <div className="relative rounded-2xl overflow-hidden bg-black">
                <div id="qr-reader" className="w-full" />
                {/* Scanning animation overlay */}
                <div className="absolute inset-0 pointer-events-none">
                  {/* Corner brackets */}
                  {['top-4 left-4', 'top-4 right-4', 'bottom-4 left-4', 'bottom-4 right-4'].map((pos, i) => (
                    <div key={i} className={`absolute ${pos} w-8 h-8`}>
                      <div className={`absolute border-brand-400 border-2
                        ${i < 2 ? 'top-0' : 'bottom-0'}
                        ${i % 2 === 0 ? 'left-0 border-r-0 border-b-0' : 'right-0 border-l-0 border-b-0'}
                        ${i >= 2 && i % 2 === 0 ? 'border-r-0 border-t-0' : ''}
                        ${i >= 2 && i % 2 === 1 ? 'border-l-0 border-t-0' : ''}
                        w-full h-full`}
                      />
                    </div>
                  ))}
                  {/* Scan line */}
                  <motion.div
                    className="absolute left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-brand-400 to-transparent"
                    animate={{ top: ['20%', '80%', '20%'] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  />
                </div>
              </div>
              <p className="text-center text-xs text-gray-500 mt-4">
                Align QR code within the frame
              </p>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default QRScanner;