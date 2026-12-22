import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, Lock, MailCheck, Shield } from 'lucide-react';
import { sendFirebasePasswordResetLink } from '../../lib/firebase';
import type { PortalAuthStatus, PortalSession, PublicSettings, StaffRole } from '../../types';

interface PortalLoginViewProps {
  role: StaffRole;
  settings: PublicSettings;
  t: (key: string) => string;
  onAuthenticated: (session: PortalSession) => void;
  onBack: () => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function PortalLoginView({
  role,
  settings,
  t,
  onAuthenticated,
  onBack,
  onNotify,
}: PortalLoginViewProps) {
  const isMaster = role === 'MASTER_ADMIN';
  const [status, setStatus] = useState<PortalAuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Firebase password reset link modal/panel (NO OTP!)
  const [showReset, setShowReset] = useState(false);
  const [resetEmailInput, setResetEmailInput] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMessage, setResetMessage] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((data: PortalAuthStatus) => {
        if (active) setStatus(data);
      })
      .catch(() => {
        if (active) setErrorMsg('Could not check authentication status.');
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, [role]);

  const isConfigured = status
    ? isMaster
      ? status.masterConfigured
      : status.ownerConfigured
    : true;

  const maskedRecovery = status
    ? isMaster
      ? status.masterMaskedRecoveryEmail
      : status.ownerMaskedRecoveryEmail
    : '';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const endpoint = isConfigured ? '/api/auth/login' : '/api/auth/setup';
      const body = isConfigured
        ? { role, username, password, ...(isMaster ? { accessCode } : {}) }
        : {
            role,
            username,
            password,
            ...(isMaster ? { accessCode } : {}),
            recoveryEmail,
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as PortalSession & { error?: string };
      if (!res.ok) {
        setErrorMsg(json.error || 'Authentication failed.');
        return;
      }
      onNotify(
        'success',
        isConfigured
          ? `Signed in to ${isMaster ? t('masterPortalTitle') : t('ownerPortalTitle')}.`
          : 'Secure portal setup completed.'
      );
      onAuthenticated({
        role: json.role,
        username: json.username,
        token: json.token,
        expiresAt: json.expiresAt,
        maskedRecoveryEmail: json.maskedRecoveryEmail,
      });
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendResetLink = async (e: FormEvent) => {
    e.preventDefault();
    setResetMessage('');
    setErrorMsg('');
    setResetBusy(true);
    try {
      let targetEmail = resetEmailInput.trim();
      if (!targetEmail) {
        const res = await fetch('/api/auth/resolve-recovery-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role, username: username.trim() }),
        });
        const json = (await res.json()) as { recoveryEmail?: string; error?: string };
        if (!res.ok || !json.recoveryEmail) {
          setErrorMsg(
            json.error || 'Enter your registered Firebase email or matching username first.'
          );
          setResetBusy(false);
          return;
        }
        targetEmail = json.recoveryEmail;
      }
      await sendFirebasePasswordResetLink(targetEmail);
      setResetMessage(
        'A Firebase password reset link has been sent to your registered email address. Open that link to set a new password securely.'
      );
      onNotify('success', 'Firebase password reset link sent.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed') || msg.includes('configuration-not-found')) {
        setErrorMsg(
          'Enable the Email/Password sign-in provider in Firebase Console → Authentication → Sign-in method to send Firebase password reset links.'
        );
      } else {
        setErrorMsg('Unable to send password reset email. Verify the email is registered in Firebase Auth.');
      }
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="min-h-screen heritage-pattern flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full bg-white border border-[#e4d6be] rounded-2xl shadow-lg overflow-hidden">
        <div className={`px-6 py-6 text-[#fcf9f2] ${isMaster ? 'bg-[#1a1315]' : 'bg-[#231810]'}`}>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs text-[#e0cfa8] hover:text-white mb-4 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t('backToStore')}
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#8e1c1c] flex items-center justify-center shrink-0">
              {isMaster ? (
                <Shield className="h-5 w-5 text-[#fcf9f2]" aria-hidden="true" />
              ) : (
                <Lock className="h-5 w-5 text-[#fcf9f2]" aria-hidden="true" />
              )}
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold leading-tight">
                {isMaster ? t('masterPortalTitle') : t('ownerPortalTitle')}
              </h1>
              <p className="text-xs text-[#e0cfa8]">{settings.businessName}</p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-7">
          {loadingStatus ? (
            <p className="text-sm text-[#5c4838] text-center py-6">{t('loadingText')}</p>
          ) : !showReset ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isConfigured && (
                <div className="p-3.5 rounded-lg bg-[#f5ede0] border border-[#dcc9aa] text-xs text-[#3c2a1c] leading-relaxed">
                  {t('firstRunNotice')}
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-lg bg-[#8e1c1c]/10 border border-[#8e1c1c]/30 text-xs text-[#6f1414]">
                  {errorMsg}
                </div>
              )}

              <div>
                <label htmlFor="portal-username" className="block text-xs font-semibold text-[#5c4838] mb-1">
                  {t('usernameLabel')}
                </label>
                <input
                  id="portal-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] focus:outline-none focus:ring-2 focus:ring-[#8e1c1c]/30 focus:border-[#8e1c1c]"
                />
              </div>

              <div>
                <label htmlFor="portal-password" className="block text-xs font-semibold text-[#5c4838] mb-1">
                  {t('passwordLabel')}
                </label>
                <input
                  id="portal-password"
                  type="password"
                  autoComplete={isConfigured ? 'current-password' : 'new-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] focus:outline-none focus:ring-2 focus:ring-[#8e1c1c]/30 focus:border-[#8e1c1c]"
                />
              </div>

              {isMaster && (
                <div>
                  <label htmlFor="portal-code" className="block text-xs font-semibold text-[#5c4838] mb-1">
                    {t('accessCodeLabel')}
                  </label>
                  <input
                    id="portal-code"
                    type="password"
                    autoComplete="off"
                    required
                    value={accessCode}
                    onChange={(e) => setAccessCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2] font-mono focus:outline-none focus:ring-2 focus:ring-[#8e1c1c]/30 focus:border-[#8e1c1c]"
                  />
                </div>
              )}

              {!isConfigured && (
                <div>
                  <label htmlFor="portal-recovery" className="block text-xs font-semibold text-[#5c4838] mb-1">
                    {t('recoveryEmailLabel')}
                  </label>
                  <input
                    id="portal-recovery"
                    type="email"
                    required
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-[#8e1c1c] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#6f1414] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting
                  ? t('loadingText')
                  : isConfigured
                    ? t('loginBtn')
                    : t('setupPortalBtn')}
              </button>

              {isConfigured && (
                <button
                  type="button"
                  onClick={() => {
                    setShowReset(true);
                    setErrorMsg('');
                    setResetMessage('');
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#5c4838] hover:text-[#8e1c1c] pt-2 cursor-pointer"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('forgotPasswordBtn')}
                </button>
              )}
            </form>
          ) : (
            <form onSubmit={handleSendResetLink} className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#231810]">
                <MailCheck className="h-4 w-4 text-[#245c36]" aria-hidden="true" />
                Firebase Email Verification Reset Link
              </div>
              <p className="text-xs text-[#5c4838] leading-relaxed">
                Enter your registered Firebase email address below to receive a secure password
                reset link{maskedRecovery ? ` (registered recovery: ${maskedRecovery})` : ''}.
              </p>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-[#8e1c1c]/10 border border-[#8e1c1c]/30 text-xs text-[#6f1414]">
                  {errorMsg}
                </div>
              )}
              {resetMessage && (
                <div className="p-3 rounded-lg bg-[#245c36]/10 border border-[#245c36]/30 text-xs text-[#1a4528]">
                  {resetMessage}
                </div>
              )}

              <div>
                <label htmlFor="reset-email" className="block text-xs font-semibold text-[#5c4838] mb-1">
                  Registered Email Address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={resetEmailInput}
                  onChange={(e) => setResetEmailInput(e.target.value)}
                  placeholder="Optional if username entered"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#dcc9aa] rounded-lg bg-[#fcf9f2]"
                />
              </div>

              <button
                type="submit"
                disabled={resetBusy}
                className="w-full py-2.5 bg-[#245c36] text-[#fcf9f2] rounded-lg text-sm font-semibold hover:bg-[#1a4528] disabled:opacity-50 cursor-pointer"
              >
                {resetBusy ? t('loadingText') : t('sendResetLinkBtn')}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowReset(false);
                  setErrorMsg('');
                }}
                className="w-full text-xs font-medium text-[#5c4838] hover:text-[#231810] pt-1 cursor-pointer"
              >
                {t('cancelBtn')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
