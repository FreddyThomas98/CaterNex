import React, { useState } from 'react';
import { User, Tenant } from '../types';
import { api } from '../services/api';
import { Lock, Mail, ArrowRight, ShieldCheck, Eye, EyeOff } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (user: User, token: string, tenant: Tenant | null) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your email and password');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(email.trim(), password);
      localStorage.setItem('catering_token', res.token);
      localStorage.setItem('catering_user', JSON.stringify(res.user));
      if (res.tenant) {
        localStorage.setItem('active_tenant', JSON.stringify(res.tenant));
        localStorage.setItem('active_tenant_id', String(res.tenant.id));
      } else {
        localStorage.removeItem('active_tenant_id');
      }
      onLoginSuccess(res.user, res.token, res.tenant);
    } catch (err: any) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100dvh',
      backgroundColor: '#F8FAFC',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.25rem'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '410px',
        backgroundColor: '#FFFFFF',
        borderRadius: '18px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 8px 30px rgba(15, 23, 42, 0.06)',
        padding: '2rem 1.65rem'
      }}>
        {/* Brand Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.75rem' }}>
          <img
            src="/caternex-icon.svg"
            alt="CaterNex"
            style={{ width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0 }}
          />
          <div>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 700, lineHeight: 1.15, color: '#0F172A' }}>
              CaterNex
            </h1>
            <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 500 }}>
              Catering & Banquet OS
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '1.4rem' }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0F172A', marginBottom: '0.2rem' }}>
            Sign in
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748B' }}>
            Enter your account credentials to continue.
          </p>
        </div>

        {error && (
          <div style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#B91C1C',
            padding: '0.7rem 0.85rem',
            borderRadius: '10px',
            fontSize: '0.8125rem',
            marginBottom: '1.1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <ShieldCheck size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{
              display: 'block',
              fontSize: '0.76rem',
              fontWeight: 600,
              color: '#334155',
              marginBottom: '0.35rem'
            }}>
              Email / Username
            </label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={16}
                color="#94A3B8"
                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                inputMode="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="form-control"
                style={{ paddingLeft: '2.45rem', minHeight: '44px' }}
                autoFocus
              />
            </div>
          </div>

          <div>
            <label style={{
              display: 'block',
              fontSize: '0.76rem',
              fontWeight: 600,
              color: '#334155',
              marginBottom: '0.35rem'
            }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock
                size={16}
                color="#94A3B8"
                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="form-control"
                style={{ paddingLeft: '2.45rem', paddingRight: '2.5rem', minHeight: '44px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748B',
                  padding: '0.2rem',
                  display: 'flex'
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '0.35rem' }}
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.74rem', color: '#94A3B8' }}>
          CaterNex Cloud • Contact your admin for account access
        </div>
      </div>
    </div>
  );
};
