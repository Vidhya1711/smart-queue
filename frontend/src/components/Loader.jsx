// ============================================================
// LOADER COMPONENT — Animated loading states
// ============================================================
import { motion } from 'framer-motion';

// Full-page loader
export const PageLoader = () => (
  <div className="min-h-screen animated-bg flex items-center justify-center">
    <motion.div
      className="flex flex-col items-center gap-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="relative">
        <div className="w-16 h-16 rounded-full border-4 border-brand-800 border-t-brand-500 animate-spin" />
        <div className="absolute inset-0 w-16 h-16 rounded-full border-4 border-transparent border-b-purple-500 animate-spin"
          style={{ animationDirection: 'reverse', animationDuration: '0.8s' }} />
      </div>
      <p className="text-brand-300 font-display text-sm tracking-widest uppercase">Loading</p>
    </motion.div>
  </div>
);

// Skeleton card loader
export const SkeletonCard = () => (
  <div className="glass rounded-2xl p-6 space-y-4">
    <div className="shimmer h-5 rounded-lg w-2/3" />
    <div className="shimmer h-4 rounded-lg w-full" />
    <div className="shimmer h-4 rounded-lg w-4/5" />
    <div className="shimmer h-10 rounded-xl w-1/3 mt-4" />
  </div>
);

// Inline spinner
export const Spinner = ({ size = 5, color = 'brand-500' }) => (
  <div className={`w-${size} h-${size} rounded-full border-2 border-gray-700 border-t-${color} animate-spin`} />
);

export default PageLoader;