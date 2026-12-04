import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Lock, ShieldCheck } from 'lucide-react';
import {
  staffLogin,
  getStaffAuthStatus,
  setupStaffPasscode,
} from '../../services/staffAuthService';

export default function AdminLogin() {
  const { isAdmin, login } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [checkingConfig, setCheckingConfig] = useState(true);

  useEffect(() => {
    let active = true;
    getStaffAuthStatus()
      .then((status) => {
        if (!active) return;
        if (!status.adminConfigured) {
          setIsSetupMode(true);
        }
      })
      .finally(() => {
        if (active) setCheckingConfig(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = password.trim();
    if (isSetupMode) {
      if (trimmed.length < 4) {
        setError('Password must be at least 4 characters.');
        return;
      }
      if (trimmed !== confirmPassword.trim()) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        const result = await setupStaffPasscode('admin', trimmed, 'Admin');
        if (!result.ok) {
          setError(result.error || 'Could not configure admin password.');
          return;
        }
        login();
        navigate('/admin');
      } catch (err: any) {
        setError(err?.message || 'Could not configure admin password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const result = await staffLogin('admin', trimmed, 'Admin');
      if (!result.ok) {
        if (result.needsSetup) {
          setIsSetupMode(true);
          setConfirmPassword(trimmed);
        }
        setError(result.error || 'Incorrect password.');
        return;
      }
      login();
      navigate('/admin');
    } catch (err: any) {
      setError(err?.message || 'Incorrect password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white p-8 md:p-10 rounded-sm border border-border">
        <div className="mb-8">
          <p className="text-xs font-medium text-accent mb-1">DineView Administration</p>
          <h1 className="text-2xl sm:text-3xl font-serif font-medium text-text-primary tracking-tight">
            {isSetupMode ? 'Set Up Admin Password' : 'Admin Sign In'}
          </h1>
          <p className="text-sm text-text-secondary mt-1.5">
            {isSetupMode
              ? 'First-run setup: create an admin password to manage orders, table sessions, QR codes, and menu items (or set ADMIN_PASSCODE in Settings → Secrets).'
              : 'Sign in to manage orders, table sessions, QR codes, and menu items.'}
          </p>
        </div>

        {isSetupMode && !error && (
          <div className="mb-6 p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-sm text-xs flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <div className="flex-1 leading-snug">
              No <span className="font-mono">ADMIN_PASSCODE</span> secret is set yet. Choose an initial password below to claim admin access for this server session.
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-text-secondary mb-1.5">
              {isSetupMode ? 'Choose Admin Password (min 4 characters)' : 'Password'}
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type="password"
                placeholder={isSetupMode ? 'Create password' : 'Enter password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                autoFocus
                className={`w-full px-3.5 py-2.5 pe-10 rounded-sm border text-sm text-text-primary outline-none transition-colors ${
                  error ? 'border-red-500 bg-red-50/40' : 'border-border focus:border-text-primary bg-white'
                }`}
              />
              <Lock className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
            {!isSetupMode && error && <p className="text-red-600 text-xs mt-2">{error}</p>}
          </div>

          {isSetupMode && (
            <div>
              <label htmlFor="admin-confirm-password" className="block text-xs font-medium text-text-secondary mb-1.5">
                Confirm Admin Password
              </label>
              <div className="relative">
                <input
                  id="admin-confirm-password"
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError(null);
                  }}
                  className={`w-full px-3.5 py-2.5 pe-10 rounded-sm border text-sm text-text-primary outline-none transition-colors ${
                    error ? 'border-red-500 bg-red-50/40' : 'border-border focus:border-text-primary bg-white'
                  }`}
                />
                <Lock className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
              {error && <p className="text-red-600 text-xs mt-2">{error}</p>}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || checkingConfig}
            className="w-full bg-text-primary text-bg-primary px-6 py-3 rounded-sm text-xs font-medium hover:bg-text-primary/90 transition-colors mt-2 disabled:opacity-60"
          >
            {submitting
              ? isSetupMode
                ? 'Saving Password...'
                : 'Authenticating...'
              : isSetupMode
              ? 'Save Password & Sign In'
              : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
