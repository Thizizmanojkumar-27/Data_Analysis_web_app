import React, { useState, useRef, useEffect } from 'react';
import { Mail, Lock, User, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

// --- Reusable Input Component ---
const InputField = ({ icon: Icon, label, type = 'text', value, onChange, required }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isPassword = type === 'password';
  const actualType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="input-group" style={{ position: 'relative', marginBottom: '1.5rem' }}>
      <div style={{ 
        position: 'absolute', left: '0.75rem', top: '1rem', 
        color: isFocused ? 'var(--primary)' : 'var(--text-dim)',
        transition: 'color 0.3s'
      }}>
        <Icon size={20} />
      </div>

      <input
        type={actualType}
        className="input-field"
        style={{ 
          paddingLeft: '2.75rem', 
          background: 'transparent', 
          border: 'none',
          borderBottom: `2px solid ${isFocused ? 'var(--primary)' : 'var(--border)'}`,
          borderRadius: 0,
          transition: 'all 0.3s'
        }}
        placeholder={label}
        value={value}
        onChange={onChange}
        onFocus={() => setIsFocused(true)}
        onBlur={(e) => setIsFocused(e.target.value !== '')}
        required={required}
      />

      {isPassword && (
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          style={{ 
            position: 'absolute', right: '0.75rem', top: '1rem', 
            background: 'none', border: 'none', color: 'var(--text-dim)', 
            cursor: 'pointer' 
          }}
        >
          {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      )}
    </div>
  );
};

export default function Auth({ setAuth }) {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const cardRef = useRef(null);
  const [transform, setTransform] = useState('perspective(1000px) rotateX(0deg) rotateY(0deg)');

  // Form State
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const { left, top, width, height } = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - left - width / 2) / 25; 
    const y = -(e.clientY - top - height / 2) / 25;
    setTransform(`perspective(1000px) rotateX(${y}deg) rotateY(${x}deg) scale3d(1.02, 1.02, 1.02)`);
  };

  const handleMouseLeave = () => {
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    
    const endpoint = isLogin ? '/auth/login' : '/auth/register';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Action failed');
      
      if (isLogin) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setAuth(data.user);
        navigate('/');
      } else {
        alert('Account created! You can now log in.');
        setIsLogin(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', width: '100vw', background: 'var(--bg-main)', 
      display: 'flex', alignItems: 'center', justifyContent: 'center', 
      overflow: 'hidden', position: 'relative' 
    }}>
      
      {/* Animated Orbs */}
      <div className="orb" style={{ top: '-10%', left: '-10%', background: 'rgba(124, 58, 237, 0.2)', width: '400px', height: '400px' }}></div>
      <div className="orb" style={{ bottom: '-10%', right: '-10%', background: 'rgba(192, 38, 211, 0.1)', width: '500px', height: '500px' }}></div>

      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ transform, transition: 'transform 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)', zIndex: 10 }}
        className="w-full max-w-md mx-4"
      >
        <div className="glass-card" style={{ padding: '2.5rem', position: 'relative', overflow: 'hidden' }}>
          
          <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', h: '4px', background: 'linear-gradient(90deg, #8b5cf6, #d946ef, #3b82f6)' }}></div>

          {/* Toggle Switch */}
          <div style={{ 
            display: 'flex', background: 'rgba(15, 23, 42, 0.5)', borderRadius: '100px', 
            padding: '4px', marginBottom: '2rem', position: 'relative', border: '1px solid var(--border)' 
          }}>
            <motion.div 
              animate={{ x: isLogin ? 0 : '100%' }}
              style={{ 
                position: 'absolute', top: '4px', bottom: '4px', width: 'calc(50% - 4px)', 
                background: 'linear-gradient(90deg, #7c3aed, #c026d3)', borderRadius: '100px', 
                zIndex: 0 
              }}
            />
            <button
              onClick={() => setIsLogin(true)}
              style={{ flex: 1, padding: '0.75rem', fontSize: '0.875rem', fontWeight: 600, zIndex: 1, background: 'none', border: 'none', color: isLogin ? 'white' : 'var(--text-dim)', cursor: 'pointer', transition: 'color 0.3s' }}
            >Sign In</button>
            <button
              onClick={() => setIsLogin(false)}
              style={{ flex: 1, padding: '0.75rem', fontSize: '0.875rem', fontWeight: 600, zIndex: 1, background: 'none', border: 'none', color: !isLogin ? 'white' : 'var(--text-dim)', cursor: 'pointer', transition: 'color 0.3s' }}
            >Sign Up</button>
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h2>
            <p className="text-dim">
              {isLogin ? 'Enter your details to access your account.' : 'Join the professional data analysis platform.'}
            </p>
          </div>

          {error && <p style={{ color: 'var(--error)', fontSize: '0.875rem', marginBottom: '1rem', textAlign: 'center' }}>{error}</p>}

          <form onSubmit={handleSubmit}>
            <AnimatePresence mode="wait">
              <motion.div
                key={isLogin ? 'login' : 'signup'}
                initial={{ opacity: 0, x: isLogin ? -20 : 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: isLogin ? 20 : -20 }}
              >
                {!isLogin && (
                  <InputField 
                    icon={User} label="Full Name" type="text" required 
                    value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                )}
                <InputField 
                  icon={Mail} label="Email Address" type="email" required 
                  value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
                <InputField 
                  icon={Lock} label="Password" type="password" required 
                  value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})}
                />
              </motion.div>
            </AnimatePresence>

            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary"
              style={{ width: '100%', padding: '1rem', marginTop: '1rem', borderRadius: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              {isLoading ? <Loader2 size={20} className="animate-spin" /> : (
                <>
                  {isLogin ? 'Sign In' : 'Create Account'} <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
