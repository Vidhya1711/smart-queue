// ============================================================
// USER DASHBOARD — Join queue, view tokens, live updates
// ============================================================
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import TokenCard from '../components/TokenCard';
import { SkeletonCard } from '../components/Loader';
import {
  Plus, RefreshCw, Clock, Users, Layers,
  ChevronDown, AlertCircle, Zap, CheckCircle
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const locationState = useLocation();

  const [services, setServices] = useState([]);
  const [myTokens, setMyTokens] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingTokens, setLoadingTokens] = useState(true);
  const [joining, setJoining] = useState(null);
  const [selectedService, setSelectedService] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('normal');
  const [showJoinPanel, setShowJoinPanel] = useState(false);

  const fetchServices = useCallback(async () => {
    try {
      const { data } = await api.get('/queue/services');
      setServices(data);
    } catch {
      toast.error('Failed to load services');
    } finally {
      setLoadingServices(false);
    }
  }, []);

  const fetchMyTokens = useCallback(async () => {
    try {
      const { data } = await api.get('/queue/my-tokens');
      setMyTokens(data);
    } catch {
      toast.error('Failed to load your tokens');
    } finally {
      setLoadingTokens(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
    fetchMyTokens();
  }, []);

  // Handle location QR state (from QR scan redirect)
  useEffect(() => {
    if (locationState.state?.locationData) {
      setShowJoinPanel(true);
      toast.success(`📍 ${locationState.state.locationData.name} — Select a service below`);
    }
  }, [locationState.state]);

  // Socket: real-time queue updates
  useEffect(() => {
    if (!socket) return;

    socket.on('queue:updated', () => {
      fetchMyTokens();
      fetchServices();
    });

    socket.on('queue:next', ({ serviceId, token }) => {
      fetchMyTokens();
      fetchServices();
    });

    // Personal call notification
    socket.on(`user:${user?._id}:called`, ({ message }) => {
      toast.custom((t) => (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 px-4 py-3 bg-green-500 text-white rounded-2xl shadow-lg max-w-sm"
        >
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
            <CheckCircle size={18} />
          </div>
          <div>
            <p className="font-semibold text-sm">You're being called!</p>
            <p className="text-xs opacity-80">{message}</p>
          </div>
        </motion.div>
      ), { duration: 8000 });

      fetchMyTokens();
    });

    return () => {
      socket.off('queue:updated');
      socket.off('queue:next');
      socket.off(`user:${user?._id}:called`);
    };
  }, [socket, user, fetchMyTokens, fetchServices]);

  const joinQueue = async () => {
    if (!selectedService) {
      toast.error('Please select a service');
      return;
    }
    setJoining(selectedService);
    try {
      const { data } = await api.post('/queue/join', {
        serviceId: selectedService,
        priority: selectedPriority
      });
      toast.success(`✅ Token ${data.tokenLabel} issued! You're #${data.position} in queue.`);
      setShowJoinPanel(false);
      setSelectedService('');
      fetchMyTokens();
      fetchServices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to join queue');
    } finally {
      setJoining(null);
    }
  };

  const cancelToken = async (tokenId) => {
    try {
      await api.put(`/queue/cancel/${tokenId}`);
      toast.success('Token cancelled');
      fetchMyTokens();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel');
    }
  };

  return (
    <div className="min-h-screen animated-bg pt-20 pb-12">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">

        {/* Welcome header */}
        <motion.div
          className="mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="font-display font-bold text-2xl text-white mb-1">
            Hey, <span className="gradient-text">{user?.name?.split(' ')[0]}</span> 👋
          </h1>
          <p className="text-gray-400 text-sm">Manage your queue tokens in real-time</p>
        </motion.div>

        {/* Quick stats */}
        <motion.div
          className="grid grid-cols-3 gap-3 mb-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          {[
            { label: 'Active Tokens', value: myTokens.length, icon: Layers, color: 'brand' },
            { label: 'Services', value: services.filter(s => !s.isPaused).length, icon: CheckCircle, color: 'green' },
            { label: 'Total Waiting', value: services.reduce((sum, s) => sum + (s.waitingCount || 0), 0), icon: Users, color: 'purple' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="glass rounded-2xl border border-white/5 p-4 text-center">
              <p className="text-2xl font-display font-bold text-white">{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </motion.div>

        {/* Join Queue Panel */}
        <motion.div
          className="glass rounded-2xl border border-brand-500/20 mb-6 overflow-hidden"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <button
            onClick={() => setShowJoinPanel(!showJoinPanel)}
            className="w-full flex items-center justify-between p-5 hover:bg-white/2 transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-500/20 flex items-center justify-center">
                <Plus size={18} className="text-brand-400" />
              </div>
              <div className="text-left">
                <p className="text-white font-semibold text-sm">Join a Queue</p>
                <p className="text-gray-400 text-xs">Select service and get your token</p>
              </div>
            </div>
            <motion.div
              animate={{ rotate: showJoinPanel ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown size={18} className="text-gray-500" />
            </motion.div>
          </button>

          <AnimatePresence>
            {showJoinPanel && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="border-t border-white/5"
              >
                <div className="p-5 space-y-4">
                  {/* Service selector */}
                  <div>
                    <label className="block text-xs text-gray-400 mb-2 font-medium">Select Service</label>
                    {loadingServices ? (
                      <div className="shimmer h-12 rounded-xl" />
                    ) : (
                      <div className="grid gap-2">
                        {services.map(service => (
                          <motion.button
                            key={service._id}
                            onClick={() => setSelectedService(service._id)}
                            disabled={service.isPaused}
                            className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all text-left
                              ${selectedService === service._id
                                ? 'border-brand-500/40 bg-brand-500/10'
                                : 'border-white/5 bg-white/2 hover:bg-white/5'
                              }
                              ${service.isPaused ? 'opacity-40 cursor-not-allowed' : ''}
                            `}
                            whileHover={service.isPaused ? {} : { scale: 1.005 }}
                          >
                            <div>
                              <p className="text-white text-sm font-medium">{service.name}</p>
                              <p className="text-gray-400 text-xs">
                                Counter {service.counterNumber} · {service.waitingCount || 0} waiting
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-gray-400">{service.avgServiceTime} min avg</p>
                              {service.isPaused && (
                                <span className="text-xs text-yellow-400">Paused</span>
                              )}
                            </div>
                          </motion.button>
                        ))}
                        {services.length === 0 && (
                          <p className="text-gray-500 text-sm text-center py-4">No active services</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Priority selector */}
                  <div>
                    <label className="block text-xs text-gray-400 mb-2 font-medium">Priority Level</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { val: 'normal', label: 'Normal', icon: Users, color: 'brand' },
                        { val: 'priority', label: 'Priority', icon: Zap, color: 'yellow' },
                        { val: 'emergency', label: 'Emergency', icon: AlertCircle, color: 'red' },
                      ].map(({ val, label, icon: Icon, color }) => (
                        <button
                          key={val}
                          onClick={() => setSelectedPriority(val)}
                          className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-medium transition-all
                            ${selectedPriority === val
                              ? color === 'brand' ? 'bg-brand-500/15 border-brand-500/30 text-brand-300'
                                : color === 'yellow' ? 'bg-yellow-500/15 border-yellow-500/30 text-yellow-300'
                                : 'bg-red-500/15 border-red-500/30 text-red-300'
                              : 'border-white/5 text-gray-500 hover:border-white/10'
                            }`}
                        >
                          <Icon size={16} />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <motion.button
                    onClick={joinQueue}
                    disabled={!selectedService || !!joining}
                    className="w-full py-3.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-semibold text-sm transition-all glow-blue disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {joining ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <><Plus size={16} /> Get Token</>
                    )}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* My Active Tokens */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-white">Your Active Tokens</h2>
            <button
              onClick={fetchMyTokens}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-brand-400 transition-all"
            >
              <RefreshCw size={13} />
              Refresh
            </button>
          </div>

          {loadingTokens ? (
            <div className="space-y-4">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : myTokens.length === 0 ? (
            <motion.div
              className="glass rounded-2xl border border-white/5 p-10 text-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <div className="w-14 h-14 rounded-2xl bg-white/3 flex items-center justify-center mx-auto mb-4">
                <Clock size={24} className="text-gray-500" />
              </div>
              <p className="text-gray-400 font-medium mb-1">No active tokens</p>
              <p className="text-gray-600 text-sm">Join a queue above to get your token</p>
            </motion.div>
          ) : (
            <AnimatePresence mode="popLayout">
              <div className="space-y-4">
                {myTokens.map(token => (
                  <TokenCard
                    key={token._id}
                    token={token}
                    onCancel={cancelToken}
                  />
                ))}
              </div>
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;