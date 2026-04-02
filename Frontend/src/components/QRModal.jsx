import { AnimatePresence, motion } from 'framer-motion';
import QRCode from 'react-qr-code';

export default function QRModal({ refugeeId, onClose }) {
  if (refugeeId == null) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="relative bg-white rounded-3xl p-8 shadow-2xl border border-slate-100 flex flex-col items-center gap-4 max-w-xs w-full mx-4"
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ duration: 0.25 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button onClick={onClose}
            className="absolute top-4 right-4 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 text-sm transition-colors"
            aria-label="Close">×</button>

          <div className="text-center">
            <p className="font-bold text-slate-800">Refugee QR Code</p>
            <p className="text-xs text-slate-400 mt-0.5">Scan to verify identity</p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
            <QRCode value={String(refugeeId)} size={160} />
          </div>

          <div className="bg-blue-50 rounded-xl px-4 py-2 text-center">
            <p className="text-xs text-blue-500 font-medium">Refugee ID</p>
            <p className="text-2xl font-bold text-blue-700">#{refugeeId}</p>
          </div>

          <p className="text-xs text-slate-400 text-center">
            This QR code encodes the refugee's unique blockchain ID for instant verification.
          </p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
