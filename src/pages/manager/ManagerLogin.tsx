import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, ArrowRight, AlertCircle, ShieldCheck } from 'lucide-react';
import {
  staffLogin,
  getStaffAuthStatus,
  setupStaffPasscode,
  getInMemoryStaffSession,
} from '../../services/staffAuthService';

export default function ManagerLogin() {
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [managerName, setManagerName] = useState('Chef Robert');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [checkingConfig, setCheckingConfig] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let active = true;
    const existing = getInMemoryStaffSession();
    if (existing?.authenticated && (existing.role === 'manager' || existing.role === 'admin')) {
      const destination = (location.state as any)?.from?.pathname || '/manager/orders';
      navigate(destination, { replace: true });
      return;
    }

    getStaffAuthStatus()
      .then((status) => {
        if (!active) return;
        if (!status.managerConfigured && !status.adminConfigured) {
          setIsSetupMode(true);
        }
      })
      .finally(() => {
        if (active) setCheckingConfig(false);
      });

    return () => {
      active = false;
    };
  }, [location.state, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedPasscode = passcode.trim();
    const resolvedName = managerName.trim() || 'Kitchen Manager';

    if (isSetupMode) {
      if (trimmedPasscode.length < 4) {
        setError('Passcode must be at least 4 characters.');
        return;
      }
      if (trimmedPasscode !== confirmPasscode.trim()) {
        setError('Passcodes do not match.');
        return;
      }
      setSubmitting(true);
      try {
        const result = await setupStaffPasscode('manager', trimmedPasscode, resolvedName);
        if (!result.ok) {
          setError(result.error || 'Could not set manager passcode.');
          return;
        }
        const destination = (location.state as any)?.from?.pathname || '/manager/orders';
        navigate(destination, { replace: true });
      } catch (err: any) {
        setError(err?.message || 'Could not set manager passcode.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const result = await staffLogin('manager', trimmedPasscode, resolvedName);
      if (!result.ok) {
        if (result.needsSetup) {
          setIsSetupMode(true);
          setConfirmPasscode(trimmedPasscode);
        }
        setError(result.error || 'Invalid manager passcode.');
        return;
      }

      const destination = (location.state as any)?.from?.pathname || '/manager/orders';
      navigate(destination, { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Invalid manager passcode.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-border rounded-sm p-8">
        <div className="mb-8">
          <span className="text-xs font-medium text-accent block mb-1">
            DineView Dispatch
          </span>
          <h1 className="text-2xl font-serif font-semibold text-text-primary tracking-tight">
            {isSetupMode ? 'Set Up Kitchen Manager Passcode' : 'Kitchen Manager'}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            {isSetupMode
              ? 'First-run setup: create a manager passcode to unlock live kitchen tickets (or set MANAGER_PASSCODE in Settings → Secrets).'
              : 'Sign in with your manager passcode to access live kitchen tickets.'}
          </p>
        </div>

        {isSetupMode && !error && (
          <div className="mb-6 p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-sm text-xs flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <div className="flex-1 leading-snug">
              No <span className="font-mono">MANAGER_PASSCODE</span> secret is set yet. Choose an initial passcode below to claim manager access for this server session.
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-700 rounded-sm text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 leading-snug">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Manager / Chef Name
            </label>
            <input
              type="text"
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
              placeholder="e.g. Chef Robert"
              className="w-full border border-border bg-bg-primary px-3.5 py-2.5 rounded-sm text-sm text-text-primary focus:outline-none focus:border-text-primary"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              {isSetupMode ? 'Choose Manager Passcode (min 4 characters)' : 'Manager Passcode'}
            </label>
            <div className="relative">
              <input
                type="password"
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  setError(null);
                }}
                placeholder={isSetupMode ? 'Create manager passcode' : 'Enter manager passcode'}
                className="w-full border border-border bg-bg-primary px-3.5 py-2.5 rounded-sm text-sm text-text-primary focus:outline-none focus:border-text-primary pe-10"
                required
                autoFocus
              />
              <Lock className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {isSetupMode && (
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Confirm Manager Passcode
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={confirmPasscode}
                  onChange={(e) => {
                    setConfirmPasscode(e.target.value);
                    setError(null);
                  }}
                  placeholder="Re-enter manager passcode"
                  className="w-full border border-border bg-bg-primary px-3.5 py-2.5 rounded-sm text-sm text-text-primary focus:outline-none focus:border-text-primary pe-10"
                  required
                />
                <Lock className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || checkingConfig}
            className="w-full bg-text-primary text-bg-primary py-3 px-6 rounded-sm text-sm font-medium hover:bg-text-primary/90 transition-colors flex items-center justify-center gap-2 mt-4 disabled:opacity-60"
          >
            <span>
              {submitting
                ? isSetupMode
                  ? 'Saving Passcode...'
                  : 'Verifying Passcode...'
                : isSetupMode
                ? 'Save Passcode & Access Kitchen Queue'
                : 'Access Kitchen Queue'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-border text-center">
          <button
            onClick={() => navigate('/')}
            className="text-xs text-text-secondary hover:text-text-primary font-medium transition-colors"
          >
            ← Return to Customer Menu
          </button>
        </div>
      </div>
    </div>
  );
}
