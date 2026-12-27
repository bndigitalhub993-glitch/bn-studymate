import React, { useState } from 'react';
import { MailCheck, RefreshCw } from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { useAuth } from '../../contexts/AuthContext';
import { BrandLogo } from '../common/BrandLogo';

export const VerifyEmailScreen: React.FC = () => {
  const { firebaseUser, resendVerification, refreshVerificationStatus, logout } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleCheck = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const verified = await refreshVerificationStatus();
      if (!verified) {
        setMessage('Your email is still unverified. Click the link in your inbox, then try again.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to check verification status.');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await resendVerification();
      setMessage('Verification email sent. Check your inbox and spam folder.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend verification email.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0FF] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#E9E1F2] rounded-2xl p-8 text-center">
        <div className="mb-6">
          <BrandLogo variant="hero" />
        </div>
        <div className="w-11 h-11 rounded-xl bg-[#F5F0FF] text-[#6D28D9] flex items-center justify-center mx-auto mb-4 border border-[#E9E1F2]">
          <MailCheck className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-bold text-[#241B35]">Verify your email address</h1>
        <p className="mt-2 text-sm text-[#756B82] leading-relaxed">
          To keep {APP_CONFIG.name} accounts protected, please verify{' '}
          <strong className="text-[#241B35]">{firebaseUser?.email}</strong> using the link we sent to your inbox.
        </p>

        {message && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={handleCheck}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#6D28D9] py-2.5 text-sm font-semibold text-white hover:bg-[#4C1D95] transition-colors disabled:opacity-60"
          >
            <RefreshCw className="w-4 h-4" />
            I have verified — Continue
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleResend}
            className="w-full rounded-lg border border-[#E9E1F2] bg-white py-2 text-sm font-medium text-[#241B35] hover:bg-[#F5F0FF] transition-colors"
          >
            Resend verification email
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full py-2 text-xs font-medium text-[#756B82] hover:text-[#4C1D95]"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
};
