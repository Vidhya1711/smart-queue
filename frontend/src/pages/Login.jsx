// ============================================================
// LOGIN PAGE — Normal login + QR code login
// ============================================================
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import QRScanner from '../components/QRScanner';
import { LogIn, QrCode, Eye, EyeOff, ArrowRight, Zap } from 'lucide-react';

const Login = () => {
  const { login, qrLogin } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('password'); // 'password' | 'qr'
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name}! 👋`);
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQRScan = async (qrData) => {
    setShowQRScanner(false);
    setLoading(true);
    try {
      const result = await qrLogin(qrData);
      if (result.type === 'location') {
        toast.success(`📍 Location: ${result.location.name}. Select a service to join.`);
        navigate('/dashboard', { state: { locationData: result.location } });
      } else {
        toast.success(`Welcome, ${result.name}! 🎉`);
        navigate(result.role === 'admin' ? '/admin' : '/dashboard');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'QR scan failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen animated-bg flex items-center justify-center p-4 pt-20">
      {/* Background blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl" />
      </div>

      <motion.div
        className="w-full max-w-md relative z-10"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center mx-auto mb-4 glow-blue"
            whileHover={{ rotate: 5, scale: 1.05 }}
          >
            <span className="text-white font-display font-bold text-2xl">Q</span>
          </motion.div>
          <h1 className="font-display font-bold text-3xl text-white mb-2">Welcome back</h1>
          <p className="text-gray-400 text-sm">Sign in to manage your queue</p>
        </div>

        {/* Card */}
        <div className="glass rounded-3xl border border-white/8 overflow-hidden">
          {/* Tab switcher */}
          <div className="flex border-b border-white/5">
            {[
              { key: 'password', label: 'Password', icon: LogIn },
              { key: 'qr', label: 'QR Login', icon: QrCode }
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-medium transition-all ${
                  tab === key
                    ? 'text-brand-400 border-b-2 border-brand-500 bg-brand-500/5'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>

          <div className="p-6">
            <AnimatePresence mode="wait">
              {tab === 'password' ? (
                <motion.form
                  key="password-form"
                  onSubmit={handleSubmit}
                  className="space-y-4"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  <div>
                    <label className="block text-xs text-gray-400 mb-2 font-medium">Email address</label>
                    <input
                      type="email"
                      className="input-dark"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-2 font-medium">Password</label>
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        className="input-dark pr-12"
                        placeholder="••••••••"
                        value={form.password}
                        onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                      >
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <motion.button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-3.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl font-semibold text-sm transition-all glow-blue disabled:opacity-60 disabled:cursor-not-allowed"
                    whileHover={{ scale: loading ? 1 : 1.01 }}
                    whileTap={{ scale: loading ? 1 : 0.98 }}
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>Sign In <ArrowRight size={16} /></>
                    )}
                  </motion.button>
                </motion.form>
              ) : (
                <motion.div
                  key="qr-tab"
                  className="text-center space-y-5 py-2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <div className="w-20 h-20 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto">
                    <QrCode size={36} className="text-brand-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-2">Quick QR Login</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">
                      Scan the QR code at your location to instantly join the queue or log in to your account.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs text-left">
                    {[
                      { icon: '📍', text: 'Location QR → View & join available queues' },
                      { icon: '👤', text: 'Personal QR → Instant login to your account' },
                    ].map((item, i) => (
                      <div key={i} className="p-3 bg-white/3 rounded-xl border border-white/5">
                        <span className="text-lg">{item.icon}</span>
                        <p className="text-gray-400 mt-1">{item.text}</p>
                      </div>
                    ))}
                  </div>
                  <motion.button
                    onClick={() => setShowQRScanner(true)}
                    className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-brand-500 to-purple-600 text-white rounded-xl font-semibold text-sm transition-all"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Camera size={16} />
                    Open Camera & Scan
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Register link */}
        <p className="text-center text-gray-500 text-sm mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-brand-400 hover:text-brand-300 font-medium">
            Create one free →
          </Link>
        </p>

        {/* Demo credentials hint */}
        <div className="mt-4 p-4 bg-yellow-500/5 border border-yellow-500/10 rounded-2xl">
          <div className="flex items-center gap-2 mb-2">
            <Zap size={13} className="text-yellow-400" />
            <p className="text-yellow-400 text-xs font-medium">Demo Credentials</p>
          </div>
          <p className="text-gray-500 text-xs">Admin: admin@demo.com / admin123</p>
          <p className="text-gray-500 text-xs">User: user@demo.com / user123</p>
        </div>
      </motion.div>

      {/* QR Scanner Modal */}
      <AnimatePresence>
        {showQRScanner && (
          <QRScanner onScan={handleQRScan} onClose={() => setShowQRScanner(false)} />
        )}
      </AnimatePresence>
    </div>
  );
};

// Need to import Camera from lucide
import { Camera } from 'lucide-react';

export default Login;