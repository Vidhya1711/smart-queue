// ============================================================
// TOKEN CARD — Displays a user's queue token with live info
// ============================================================
import { motion } from 'framer-motion';
import { Clock, Hash, AlertCircle, X, Users, Zap } from 'lucide-react';

const priorityConfig = {
  normal: { label: 'Normal', color: 'brand', icon: null },
  priority: { label: 'Priority', color: 'yellow', icon: Zap },
  emergency: { label: 'Emergency', color: 'red', icon: AlertCircle },
};

const statusConfig = {
  waiting: { label: 'Waiting', bg: 'bg-yellow-500/10', text: 'text-yellow-400', border: 'border-yellow-500/20' },
  serving: { label: 'Now Serving!', bg: 'bg-green-500/10', text: 'text-green-400', border: 'border-green-500/20' },
  completed: { label: 'Completed', bg: 'bg-gray-500/10', text: 'text-gray-400', border: 'border-gray-500/20' },
  cancelled: { label: 'Cancelled', bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20' },
};

const TokenCard = ({ token, onCancel, showCancel = true }) => {
  const priority = priorityConfig[token.priority] || priorityConfig.normal;
  const status = statusConfig[token.status] || statusConfig.waiting;
  const PriorityIcon = priority.icon;

  return (
    <motion.div
      className={`glass rounded-2xl border border-white/8 overflow-hidden ${
        token.status === 'serving' ? 'token-pulse glow-green border-green-500/30' : ''
      }`}
      layout
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -2 }}
    >
      {/* Top strip: service name + status */}
      <div className="flex items-center justify-between px-5 py-3 bg-white/2 border-b border-white/5">
        <span className="text-sm text-gray-300 font-medium">{token.service?.name}</span>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${status.bg} ${status.text} ${status.border}`}>
          {status.label}
        </span>
      </div>

      <div className="p-5">
        {/* Token number — large display */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="text-xs text-gray-500 mb-1">Your Token</p>
            <motion.h2
              className="text-5xl font-display font-bold gradient-text"
              key={token.tokenLabel}
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
            >
              {token.tokenLabel}
            </motion.h2>
          </div>

          {/* Priority badge */}
          {priority.icon && (
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl
              ${priority.color === 'red' ? 'bg-red-500/10 border border-red-500/20 text-red-400' : 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400'}
              text-xs font-semibold`}
            >
              <PriorityIcon size={13} />
              {priority.label}
            </div>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="text-center p-3 bg-white/3 rounded-xl border border-white/5">
            <Users size={14} className="text-brand-400 mx-auto mb-1" />
            <p className="text-xl font-display font-bold text-white">{token.position}</p>
            <p className="text-xs text-gray-500">Position</p>
          </div>
          <div className="text-center p-3 bg-white/3 rounded-xl border border-white/5">
            <Hash size={14} className="text-brand-400 mx-auto mb-1" />
            <p className="text-xl font-display font-bold text-white">{token.service?.currentToken || '—'}</p>
            <p className="text-xs text-gray-500">Current</p>
          </div>
          <div className="text-center p-3 bg-white/3 rounded-xl border border-white/5">
            <Clock size={14} className="text-brand-400 mx-auto mb-1" />
            <p className="text-xl font-display font-bold text-white">{token.estimatedWaitTime || 0}</p>
            <p className="text-xs text-gray-500">Min wait</p>
          </div>
        </div>

        {/* Progress bar for position */}
        {token.status === 'waiting' && (
          <div className="mb-5">
            <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
              <span>Queue progress</span>
              <span>{token.position} ahead</span>
            </div>
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-brand-500 to-purple-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(5, 100 - (token.position * 10))}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </div>
          </div>
        )}

        {/* Calling alert */}
        {token.status === 'serving' && (
          <motion.div
            className="flex items-center gap-3 p-3 rounded-xl bg-green-500/10 border border-green-500/20 mb-4"
            animate={{ opacity: [1, 0.7, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0">
              <AlertCircle size={16} className="text-green-400" />
            </div>
            <div>
              <p className="text-green-400 text-sm font-semibold">You're being called!</p>
              <p className="text-green-300/70 text-xs">Please proceed to Counter {token.service?.counterNumber}</p>
            </div>
          </motion.div>
        )}

        {/* Cancel button */}
        {showCancel && token.status === 'waiting' && onCancel && (
          <motion.button
            onClick={() => onCancel(token._id)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-500/20 text-red-400 hover:bg-red-500/10 transition-all text-sm font-medium"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
          >
            <X size={14} />
            Cancel Token
          </motion.button>
        )}
      </div>
    </motion.div>
  );
};

export default TokenCard;