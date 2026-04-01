// ============================================================
// DISPLAY SCREEN — Public TV display with live token updates
// ============================================================
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../context/SocketContext';
import api from '../utils/api';
import { Monitor, Clock, ChevronRight } from 'lucide-react';

const DisplayScreen = () => {
  const { socket } = useSocket();
  const [queues, setQueues] = useState([]);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [newCall, setNewCall] = useState(null);

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchDisplayData = async () => {
    try {
      const { data: services } = await api.get('/queue/services');
      const displayData = await Promise.all(
        services.map(async (svc) => {
          const { data } = await api.get(`/queue/display/${svc._id}`);
          return data;
        })
      );
      setQueues(displayData.filter(d => d.service));
    } catch {}
  };

  useEffect(() => {
    fetchDisplayData();
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('queue:next', (data) => {
      if (data.token) {
        // Show big flash notification
        setNewCall(data.token);
        setTimeout(() => setNewCall(null), 4000);
      }
      fetchDisplayData();
    });

    socket.on('queue:updated', fetchDisplayData);
    socket.on('queue:paused', fetchDisplayData);

    return () => {
      socket.off('queue:next');
      socket.off('queue:updated');
      socket.off('queue:paused');
    };
  }, [socket]);

  return (
    <div className="min-h-screen bg-[#060611] pt-0 relative overflow-hidden">
      {/* Grid background */}
      <div className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: 'linear-gradient(rgba(77,98,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(77,98,255,0.5) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }}
      />

      {/* Header bar */}
      <div className="relative z-10 flex items-center justify-between px-8 py-5 border-b border-white/5 glass">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center">
            <span className="text-white font-display font-bold">Q</span>
          </div>
          <div>
            <h1 className="font-display font-bold text-white text-xl">QueueSmart</h1>
            <p className="text-gray-500 text-xs">Live Queue Display</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-display font-bold text-white text-2xl">
            {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </p>
          <p className="text-gray-500 text-xs">
            {currentTime.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
      </div>

      {/* Main display */}
      <div className="relative z-10 p-8">
        {queues.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-96">
            <Monitor size={48} className="text-gray-700 mb-4" />
            <p className="text-gray-500 text-xl font-display">No active queues</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {queues.map(({ service, serving, nextUp }, idx) => (
              <motion.div
                key={service._id}
                className="glass rounded-3xl border border-white/8 overflow-hidden"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.1 }}
              >
                {/* Counter header */}
                <div className="px-6 py-4 bg-gradient-to-r from-brand-500/10 to-purple-500/10 border-b border-white/5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display font-bold text-white text-lg">{service.name}</h2>
                      <p className="text-gray-400 text-sm">Counter {service.counterNumber}</p>
                    </div>
                    <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium
                      ${service.isPaused
                        ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400'
                        : 'bg-green-500/10 border border-green-500/20 text-green-400'
                      }`}>
                      <span className={`status-dot ${service.isPaused ? 'bg-yellow-400' : 'bg-green-400'}`} />
                      {service.isPaused ? 'Paused' : 'Active'}
                    </div>
                  </div>
                </div>

                {/* Now serving — BIG display */}
                <div className="px-6 py-8 text-center border-b border-white/5">
                  <p className="text-gray-400 text-sm mb-3 uppercase tracking-widest">Now Serving</p>
                  <AnimatePresence mode="wait">
                    {serving ? (
                      <motion.div
                        key={serving.tokenLabel}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.2 }}
                        className="token-pulse"
                      >
                        <p className="font-display font-bold text-6xl gradient-text">{serving.tokenLabel}</p>
                        <p className="text-gray-400 text-sm mt-2">{serving.user?.name}</p>
                      </motion.div>
                    ) : (
                      <motion.p
                        key="empty"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="font-display font-bold text-5xl text-gray-700"
                      >
                        —
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                {/* Next up list */}
                <div className="px-6 py-4">
                  <p className="text-gray-500 text-xs uppercase tracking-wider mb-3">Next in Queue</p>
                  <div className="space-y-2">
                    {nextUp.slice(0, 4).map((token, i) => (
                      <motion.div
                        key={token._id}
                        className="flex items-center gap-3"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                      >
                        <span className="text-xs text-gray-600 w-4">{i + 1}</span>
                        <div
                          className={`flex-1 flex items-center justify-between py-2 px-3 rounded-lg
                            ${i === 0 ? 'bg-brand-500/10 border border-brand-500/15' : 'bg-white/2'}`}
                        >
                          <span className={`font-mono font-semibold text-sm
                            ${i === 0 ? 'text-brand-300' : 'text-gray-400'}`}>
                            {token.tokenLabel}
                          </span>
                          {i === 0 && <ChevronRight size={14} className="text-brand-400" />}
                        </div>
                      </motion.div>
                    ))}
                    {nextUp.length === 0 && (
                      <p className="text-gray-600 text-sm text-center py-2">Queue empty</p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Flash notification when token is called */}
      <AnimatePresence>
        {newCall && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="bg-gradient-to-br from-brand-600 to-purple-600 rounded-3xl p-12 text-center shadow-2xl border border-brand-400/30"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.2, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            >
              <p className="text-white/70 text-lg uppercase tracking-widest mb-2">Now Calling</p>
              <p className="font-display font-bold text-8xl text-white mb-2">{newCall.tokenLabel}</p>
              <p className="text-white/60 text-base">{newCall.user?.name}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DisplayScreen;