import React, { useState } from 'react';
import { Bell, CheckCircle2, CreditCard, ShieldAlert, Trash2 } from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { useAuth } from '../../contexts/AuthContext';
import { AppNotification } from '../../types/academic';

export const NotificationsView: React.FC<{
  notifications: AppNotification[];
  onMarkRead: (id: string) => Promise<void>;
}> = ({ notifications, onMarkRead }) => {
  const { profile, saveProfileUpdate } = useAuth();
  const [pushMsg, setPushMsg] = useState('');

  const enableBrowserPush = async () => {
    if (!('Notification' in window)) {
      setPushMsg('Browser notifications are not supported on this device.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      await saveProfileUpdate({
        privacy: { ...profile!.privacy, browserNotifications: true },
      });
      setPushMsg('Browser notifications enabled.');
    } else {
      setPushMsg('Notification permission was declined by your browser.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Notifications & Reminders</h2>
          <p className="text-sm text-zinc-600">
            Stay updated on your {APP_CONFIG.name} sessions, daily check-ins, partners, and announcements.
          </p>
        </div>
        <button
          type="button"
          onClick={enableBrowserPush}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-medium text-zinc-700 hover:bg-zinc-50 self-start"
        >
          <Bell className="w-3.5 h-3.5" />
          Enable Browser Reminders
        </button>
      </div>

      {pushMsg && (
        <p className="rounded-lg border border-[#E9E1F2] bg-[#F5F0FF] px-3 py-2 text-xs text-[#4C1D95]">{pushMsg}</p>
      )}

      <div className="bg-white border border-zinc-200 rounded-xl divide-y divide-zinc-100">
        {notifications.length === 0 ? (
          <div className="p-10 text-center">
            <Bell className="w-8 h-8 text-[#A78BFA] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#241B35]">You are all caught up on {APP_CONFIG.name}.</p>
            <p className="text-xs text-[#756B82] mt-1">{APP_CONFIG.tagline}</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div key={n.id} className={`p-4 flex items-start justify-between gap-4 ${n.read ? 'opacity-65' : ''}`}>
              <div>
                <p className="text-sm font-semibold text-zinc-900">{n.title}</p>
                <p className="text-xs text-zinc-600 mt-0.5">{n.message}</p>
                <p className="text-[11px] text-zinc-400 mt-1">{n.kind} · {n.read ? 'Read' : 'Unread'}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => onMarkRead(n.id)}
                  className="text-xs font-medium text-[#6D28D9] hover:text-[#4C1D95] shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const SubscriptionView: React.FC = () => {
  const { profile, firebaseUser } = useAuth();
  const [cadence, setCadence] = useState<'monthly' | 'quarterly' | 'annual'>('monthly');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const amount =
    cadence === 'monthly'
      ? APP_CONFIG.pricing.premium.priceMonthly
      : cadence === 'quarterly'
      ? APP_CONFIG.pricing.premium.priceQuarterly
      : APP_CONFIG.pricing.premium.priceAnnual;

  const handleCheckout = async () => {
    if (!firebaseUser?.email) return;
    setBusy(true);
    setStatus('');
    try {
      const res = await fetch('/api/payments/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: firebaseUser.email,
          planCode: cadence,
          amountNaira: amount,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setStatus(payload?.error || 'Payment checkout is not yet configured.');
        return;
      }
      setStatus(`Checkout initialized (ref: ${payload.reference}). Complete payment securely with Paystack.`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to connect to payment service.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Subscription & Plans</h2>
        <p className="text-sm text-zinc-600">
          Current tier: <strong className="text-[#6D28D9]">{profile?.plan === 'premium' ? 'Premium' : 'Free Basic'}</strong>. Premium access activates strictly after verified Paystack confirmation.
        </p>
      </div>

      <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg w-fit">
        {(['monthly', 'quarterly', 'annual'] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCadence(c)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${
              cadence === c ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white border border-zinc-200 rounded-xl p-6">
          <p className="text-xs text-zinc-500">{APP_CONFIG.pricing.free.audience}</p>
          <h3 className="text-xl font-bold text-zinc-900 mt-1">{APP_CONFIG.pricing.free.name}</h3>
          <p className="text-3xl font-bold font-mono tabular-nums text-zinc-900 mt-2">
            {APP_CONFIG.currencySymbol}0
          </p>
          <ul className="mt-5 space-y-2 text-xs text-zinc-600">
            {APP_CONFIG.pricing.free.features.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#F5F0FF] border-2 border-[#A78BFA] rounded-xl p-6">
          <p className="text-xs font-semibold text-[#6D28D9]">{APP_CONFIG.pricing.premium.audience}</p>
          <h3 className="text-xl font-bold text-zinc-900 mt-1">{APP_CONFIG.pricing.premium.name}</h3>
          <p className="text-3xl font-bold font-mono tabular-nums text-zinc-900 mt-2">
            {APP_CONFIG.currencySymbol}{amount.toLocaleString()}{' '}
            <span className="text-xs font-sans font-normal text-zinc-600">/ {cadence}</span>
          </p>
          <ul className="mt-5 space-y-2 text-xs text-zinc-700">
            {APP_CONFIG.pricing.premium.features.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0" />
                {f}
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={busy || profile?.plan === 'premium'}
            onClick={handleCheckout}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#6D28D9] py-2.5 text-sm font-semibold text-white hover:bg-[#4C1D95] disabled:opacity-60"
          >
            <CreditCard className="w-4 h-4" />
            {profile?.plan === 'premium' ? 'Active Premium Plan' : busy ? 'Checking Paystack...' : 'Upgrade via Paystack'}
          </button>
          {status && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {status}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const { profile, saveProfileUpdate, deleteAccount } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [discoverable, setDiscoverable] = useState(Boolean(profile?.privacy?.discoverableForPartners));
  const [leaderboard, setLeaderboard] = useState(Boolean(profile?.privacy?.showOnLeaderboards));
  const [shareStreak, setShareStreak] = useState(Boolean(profile?.privacy?.shareStreakWithPartners));
  const [dailyReminder, setDailyReminder] = useState(Boolean(profile?.privacy?.dailyCheckinReminder));
  const [msg, setMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveProfileUpdate({
      displayName: displayName.trim() || profile?.displayName || 'Student',
      privacy: {
        discoverableForPartners: discoverable,
        showOnLeaderboards: leaderboard,
        shareStreakWithPartners: shareStreak,
        browserNotifications: Boolean(profile?.privacy?.browserNotifications),
        dailyCheckinReminder: dailyReminder,
      },
    });
    setMsg('Profile and privacy preferences updated.');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Profile & Privacy Settings</h2>
        <p className="text-sm text-zinc-600">Control what other students see and manage your account lifecycle.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5">
        <div>
          <label className="block text-xs font-medium text-zinc-700 mb-1">Display name</label>
          <input
            type="text"
            maxLength={80}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-zinc-100">
          <p className="text-xs font-semibold text-zinc-900">Privacy & Visibility</p>
          {[
            { label: 'Appear in Accountability Partner discovery', val: discoverable, set: setDiscoverable },
            { label: 'Show my streak on the opt-in leaderboard', val: leaderboard, set: setLeaderboard },
            { label: 'Share study streak with accepted partners', val: shareStreak, set: setShareStreak },
            { label: 'Show daily check-in reminders', val: dailyReminder, set: setDailyReminder },
          ].map((opt) => (
            <label key={opt.label} className="flex items-center justify-between gap-4 text-sm text-zinc-700 cursor-pointer">
              <span>{opt.label}</span>
              <input
                type="checkbox"
                checked={opt.val}
                onChange={(e) => opt.set(e.target.checked)}
                className="w-4 h-4 accent-[#6D28D9]"
              />
            </label>
          ))}
        </div>

        {msg && <p className="text-xs text-emerald-800">{msg}</p>}

        <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#4C1D95]">
          Save Changes
        </button>
      </form>

      <div className="bg-white border border-red-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
          <ShieldAlert className="w-4 h-4" />
          Account Deletion
        </div>
        <p className="text-xs text-zinc-600">
          Permanently remove your profile document, public discovery record, and login account.
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-red-300 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete My Account
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={deleteAccount}
              className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
            >
              Confirm Permanent Deletion
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-medium"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
