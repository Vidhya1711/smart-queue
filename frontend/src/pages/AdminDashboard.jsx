// ============================================================
// ADMIN DASHBOARD — Stats, queue management, call next
// ============================================================
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useSocket } from '../context/SocketContext';
import {
  LayoutDashboard, Users, ChevronRight, Play, Pause,
  UserPlus, ArrowRight, RefreshCw, Clock, TrendingUp,
  CheckCircle, AlertCircle, Zap, Bell
} from 'lucide-react';

const StatCard = ({ label, value, icon: Icon, color = 'brand', sub }) => (
  <motion.div
    className="glass rounded-2xl border border-white/5 p-5"
    whileHover={{ y: -2 }}
  >
    <div className="flex items-start justify-between mb-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center
        ${color === 'brand' ? 'bg-brand-500/15' : color === 'green' ? 'bg-green-500/15' : color === 'yellow' ? 'bg-yellow-500/15' : 'bg-purple-500/15'}`}
      >
        <Icon size={18} className={
          color === 'brand' ? 'text-brand-400' : color === 'green' ? 'text-green-400' : color === 'yellow' ? 'text-yellow-400' : 'text-purple-400'
        } />
      </div>
    </div>
    <p className="text-3xl font-display font-bold text-white mb-1">{value}</p>
    <p className="text-xs text-gray-400">{label}</p>
    {sub && <p className="text-xs text-gray-600 mt-0.5">{sub}</p>}
  </motion.div>
);

const AdminDashboard = () => {
  const { socket } = useSocket();
  const [stats, setStats] = useState(null);
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [callingNext, setCallingNext] = useState(null);
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [showCreateService, setShowCreateService] = useState(false);
  const [walkInForm, setWalkInForm] = useState({ name: '', phone: '', serviceId: '', priority: 'normal' });
  const [serviceForm, setServiceForm] = useState({ name: '', description: '', avgServiceTime: 5, counterNumber: '' });

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, queuesRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/queues')
      ]);
      setStats(statsRes.data);
      setQueues(queuesRes.data);
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!socket) return;
    socket.on('queue:updated', fetchData);
    socket.on('queue:next', fetchData);
    socket.on('queue:paused', fetchData);
    return () => {
      socket.off('queue:updated', fetchData);
      socket.off('queue:next', fetchData);
      socket.off('queue:paused', fetchData);
    };
  }, [socket, fetchData]);

  const callNext = async (serviceId) => {
    setCallingNext(serviceId);
    try {
      const { data } = await api.post(`/admin/call-next/${serviceId}`);
      if (data.token) {
        toast.success(`📢 Now serving: ${data.token.tokenLabel}`);
      } else {
        toast('Queue is empty', { icon: '📭' });
      }
      fetchData();
    } catch (err) {
      toast.error('Failed to call next');
    } finally {
      setCallingNext(null);
    }
  };

  const togglePause = async (serviceId) => {
    try {
      const { data } = await api.put(`/admin/service/${serviceId}/toggle-pause`);
      toast.success(data.message);
      fetchData();
    } catch {
      toast.error('Failed to toggle pause');
    }
  };

  const addWalkIn = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/walk-in', walkInForm);
      toast.success('Walk-in token issued!');
      setShowWalkIn(false);
      setWalkInForm({ name: '', phone: '', serviceId: '', priority: 'normal' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add walk-in');
    }
  };

  const createService = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/service', serviceForm);
      toast.success('Service counter created!');
      setShowCreateService(false);
      setServiceForm({ name: '', description: '', avgServiceTime: 5, counterNumber: '' });
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create service');
    }
  };

  const priorityColors = {
    normal: 'text-gray-300',
    priority: 'text-yellow-400',
    emergency: 'text-red-400'
  };

  return (
    <div className="min-h-screen animated-bg pt-20 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <motion.div
          className="flex items-center justify-between mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <h1 className="font-display font-bold text-2xl text-white mb-1">Admin Dashboard</h1>
            <p className="text-gray-400 text-sm">Real-time queue management & control</p>
          </div>
          <div className="flex gap-3">
            <motion.button
              onClick={() => setShowCreateService(true)}
              className="flex items-center gap-2 px-4 py-2.5 glass rounded-xl border border-white/8 text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-all"
              whileHover={{ scale: 1.02 }}
            >
              <LayoutDashboard size={15} />
              New Counter
            </motion.button>
            <motion.button
              onClick={() => setShowWalkIn(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-brand-500 hover:bg-brand-600 rounded-xl text-sm text-white font-medium transition-all glow-blue"
              whileHover={{ scale: 1.02 }}
            >
              <UserPlus size={15} />
              Walk-in
            </motion.button>
          </div>
        </motion.div>

        {/* Stats */}
        {stats && (
          <motion.div
            className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <StatCard label="Currently Waiting" value={stats.totalWaiting} icon={Users} color="yellow" />
            <StatCard label="Served Today" value={stats.totalServedToday} icon={CheckCircle} color="green" />
            <StatCard label="Avg Wait" value={`${stats.avgWaitTime}m`} icon={Clock} color="brand" />
            <StatCard label="Active Counters" value={stats.activeServices} icon={LayoutDashboard} color="purple" />
            <StatCard label="Total Users" value={stats.totalUsers} icon={TrendingUp} color="brand" />
          </motion.div>
        )}

        {/* Queue Panels */}
        {loading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1,2].map(i => (
              <div key={i} className="glass rounded-2xl border border-white/5 p-6 space-y-4">
                <div className="shimmer h-6 rounded-lg w-1/2" />
                <div className="shimmer h-4 rounded w-3/4" />
                <div className="shimmer h-10 rounded-xl" />
              </div>
            ))}
          </div>
        ) : queues.length === 0 ? (
          <motion.div
            className="glass rounded-2xl border border-white/5 p-16 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <LayoutDashboard size={36} className="text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 font-medium mb-2">No service counters yet</p>
            <p className="text-gray-600 text-sm mb-6">Create your first counter to start managing queues</p>
            <button
              onClick={() => setShowCreateService(true)}
              className="px-6 py-3 bg-brand-500 text-white rounded-xl text-sm font-medium hover:bg-brand-600 transition-all"
            >
              Create First Counter
            </button>
          </motion.div>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {queues.map(({ service, waitingTokens, servingToken, waitingCount }, idx) => (
              <motion.div
                key={service._id}
                className="glass rounded-2xl border border-white/8 overflow-hidden"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.07 }}
              >
                {/* Counter header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-semibold text-sm">{service.name}</span>
                      {service.isPaused && (
                        <span className="text-xs bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 px-2 py-0.5 rounded-full">
                          Paused
                        </span>
                      )}
                    </div>
                    <p className="text-gray-500 text-xs mt-0.5">Counter {service.counterNumber}</p>
                  </div>
                  <button
                    onClick={() => togglePause(service._id)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all
                      ${service.isPaused
                        ? 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
                        : 'bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20'
                      }`}
                    title={service.isPaused ? 'Resume' : 'Pause'}
                  >
                    {service.isPaused ? <Play size={14} /> : <Pause size={14} />}
                  </button>
                </div>

                {/* Currently serving */}
                <div className="px-5 py-4 border-b border-white/5">
                  <p className="text-xs text-gray-500 mb-2">Currently Serving</p>
                  {servingToken ? (
                    <motion.div
                      className="flex items-center gap-3 p-3 bg-green-500/10 border border-green-500/20 rounded-xl"
                      animate={{ opacity: [1, 0.8, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                        <Bell size={16} className="text-green-400" />
                      </div>
                      <div>
                        <p className="font-display font-bold text-green-300 text-lg">{servingToken.tokenLabel}</p>
                        <p className="text-green-300/60 text-xs">{servingToken.user?.name}</p>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="p-3 bg-white/2 rounded-xl border border-white/5 text-center">
                      <p className="text-gray-500 text-sm">No one serving</p>
                    </div>
                  )}
                </div>

                {/* Queue list */}
                <div className="px-5 py-3">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs text-gray-500">Waiting Queue ({waitingCount})</p>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {waitingTokens.slice(0, 8).map((token, i) => (
                      <div key={token._id} className="flex items-center gap-3 py-1.5">
                        <span className="text-xs text-gray-600 w-4">{i + 1}</span>
                        <span className={`font-mono font-semibold text-sm ${priorityColors[token.priority]}`}>
                          {token.tokenLabel}
                        </span>
                        <span className="text-gray-500 text-xs flex-1 truncate">{token.user?.name}</span>
                        {token.priority !== 'normal' && (
                          <span className="text-xs">
                            {token.priority === 'emergency' ? '🔴' : '⚡'}
                          </span>
                        )}
                      </div>
                    ))}
                    {waitingCount === 0 && (
                      <p className="text-gray-600 text-xs text-center py-2">Queue empty</p>
                    )}
                    {waitingCount > 8 && (
                      <p className="text-gray-600 text-xs text-center">+{waitingCount - 8} more</p>
                    )}
                  </div>
                </div>

                {/* Call next button */}
                <div className="px-5 pb-5 pt-2">
                  <motion.button
                    onClick={() => callNext(service._id)}
                    disabled={!!callingNext || service.isPaused || waitingCount === 0}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-semibold text-sm transition-all glow-blue disabled:opacity-40 disabled:cursor-not-allowed"
                    whileHover={{ scale: callingNext ? 1 : 1.01 }}
                    whileTap={{ scale: callingNext ? 1 : 0.98 }}
                  >
                    {callingNext === service._id ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <><ArrowRight size={16} /> Call Next</>
                    )}
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Walk-in Modal */}
      <AnimatePresence>
        {showWalkIn && (
          <Modal title="Add Walk-in User" onClose={() => setShowWalkIn(false)}>
            <form onSubmit={addWalkIn} className="space-y-4">
              <InputField label="Customer Name *" value={walkInForm.name} onChange={v => setWalkInForm(f => ({ ...f, name: v }))} placeholder="John Doe" />
              <InputField label="Phone" value={walkInForm.phone} onChange={v => setWalkInForm(f => ({ ...f, phone: v }))} placeholder="+91 ..." type="tel" />
              <div>
                <label className="block text-xs text-gray-400 mb-2 font-medium">Service *</label>
                <select
                  className="input-dark"
                  value={walkInForm.serviceId}
                  onChange={e => setWalkInForm(f => ({ ...f, serviceId: e.target.value }))}
                  required
                >
                  <option value="">Select service...</option>
                  {queues.map(q => (
                    <option key={q.service._id} value={q.service._id}>{q.service.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-2 font-medium">Priority</label>
                <div className="grid grid-cols-3 gap-2">
                  {['normal', 'priority', 'emergency'].map(p => (
                    <button key={p} type="button"
                      onClick={() => setWalkInForm(f => ({ ...f, priority: p }))}
                      className={`py-2 rounded-xl border text-xs font-medium capitalize transition-all
                        ${walkInForm.priority === p
                          ? p === 'normal' ? 'bg-brand-500/15 border-brand-500/30 text-brand-300'
                            : p === 'priority' ? 'bg-yellow-500/15 border-yellow-500/30 text-yellow-300'
                            : 'bg-red-500/15 border-red-500/30 text-red-300'
                          : 'border-white/5 text-gray-500'
                        }`}
                    >{p}</button>
                  ))}
                </div>
              </div>
              <button type="submit"
                className="w-full py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-semibold text-sm transition-all">
                Issue Token
              </button>
            </form>
          </Modal>
        )}
      </AnimatePresence>

      {/* Create Service Modal */}
      <AnimatePresence>
        {showCreateService && (
          <Modal title="Create Service Counter" onClose={() => setShowCreateService(false)}>
            <form onSubmit={createService} className="space-y-4">
              <InputField label="Service Name *" value={serviceForm.name} onChange={v => setServiceForm(f => ({ ...f, name: v }))} placeholder="e.g. Account Services" />
              <InputField label="Description" value={serviceForm.description} onChange={v => setServiceForm(f => ({ ...f, description: v }))} placeholder="Brief description" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-2 font-medium">Counter Number *</label>
                  <input type="number" className="input-dark" placeholder="1"
                    value={serviceForm.counterNumber}
                    onChange={e => setServiceForm(f => ({ ...f, counterNumber: e.target.value }))}
                    required />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-2 font-medium">Avg Time (min)</label>
                  <input type="number" className="input-dark" placeholder="5"
                    value={serviceForm.avgServiceTime}
                    onChange={e => setServiceForm(f => ({ ...f, avgServiceTime: Number(e.target.value) }))} />
                </div>
              </div>
              <button type="submit"
                className="w-full py-3 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-semibold text-sm transition-all">
                Create Counter
              </button>
            </form>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
};

// ── Reusable mini components ──────────────────────────────────

const Modal = ({ title, onClose, children }) => (
  <motion.div
    className="fixed inset-0 z-50 flex items-center justify-center p-4"
    style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    onClick={(e) => e.target === e.currentTarget && onClose()}
  >
    <motion.div
      className="glass rounded-3xl border border-white/10 w-full max-w-md overflow-hidden"
      initial={{ scale: 0.9, y: 20 }}
      animate={{ scale: 1, y: 0 }}
      exit={{ scale: 0.9, y: 20 }}
    >
      <div className="flex items-center justify-between px-6 py-5 border-b border-white/5">
        <h3 className="font-display font-semibold text-white">{title}</h3>
        <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-gray-400">✕</button>
      </div>
      <div className="p-6">{children}</div>
    </motion.div>
  </motion.div>
);

const InputField = ({ label, value, onChange, placeholder, type = 'text' }) => (
  <div>
    <label className="block text-xs text-gray-400 mb-2 font-medium">{label}</label>
    <input type={type} className="input-dark" placeholder={placeholder}
      value={value} onChange={e => onChange(e.target.value)} />
  </div>
);

export default AdminDashboard;