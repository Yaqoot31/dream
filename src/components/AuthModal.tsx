import { useEffect, useState } from 'react';
import { Lock, ShieldCheck, UserPlus, LogIn } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { apiRequest, setSessionToken } from '@/lib/api';
import { SUPPORTED_COUNTRIES, type User } from '@/lib/types';

interface AuthModalProps {
  open: boolean;
  initialTab?: 'login' | 'register' | 'admin-claim';
  onOpenChange: (open: boolean) => void;
  onAuthenticated: (user: User) => void;
}

type SignupRole = 'customer' | 'vendor' | 'broker' | 'driver' | 'worker';

export function AuthModal({
  open,
  initialTab = 'login',
  onOpenChange,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'register' | 'admin-claim'>(initialTab);
  const [adminBootstrapRequired, setAdminBootstrapRequired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Pakistan');
  const [city, setCity] = useState('Karachi');
  const [role, setRole] = useState<SignupRole>('customer');
  const [password, setPassword] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    apiRequest<{ adminBootstrapRequired: boolean }>('/api/auth/status')
      .then((res) => {
        setAdminBootstrapRequired(res.adminBootstrapRequired);
        if (initialTab === 'admin-claim' && !res.adminBootstrapRequired) {
          setTab('login');
        }
      })
      .catch(() => {
        // leave default
      });
  }, [open, initialTab]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (tab === 'login') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setSessionToken(res.token);
        onAuthenticated(res.user);
        onOpenChange(false);
      } else if (tab === 'register') {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, phone, country, city, role, password }),
        });
        setSessionToken(res.token);
        onAuthenticated(res.user);
        onOpenChange(false);
      } else {
        const res = await apiRequest<{ token: string; user: User }>('/api/auth/claim-admin', {
          method: 'POST',
          body: JSON.stringify({ name, email, password }),
        });
        setSessionToken(res.token);
        setAdminBootstrapRequired(false);
        onAuthenticated(res.user);
        onOpenChange(false);
      }
      setPassword('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {tab === 'login'
              ? 'Sign in to Rent Kr'
              : tab === 'register'
              ? 'Create your account'
              : 'First-Run Admin Setup'}
          </DialogTitle>
          <DialogDescription className="text-slate-600 dark:text-slate-400">
            {tab === 'admin-claim'
              ? 'Claim the Super Admin credential once to unlock governance, banks, POS registry, roles, and settings. Locks permanently after setup.'
              : 'Access micro-rentals, unified bank-discount checkout, direct offers, delivery tracking, and cross-platform portals.'}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => { setTab('login'); setError(null); }}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === 'login'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" /> Sign In
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError(null); }}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === 'register'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" /> Register
          </button>
          {adminBootstrapRequired && (
            <button
              type="button"
              onClick={() => { setTab('admin-claim'); setError(null); }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === 'admin-claim'
                  ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Setup Admin
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
          {(tab === 'register' || tab === 'admin-claim') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Full Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tab === 'admin-claim' ? 'Platform Administrator' : 'Ayesha Siddiqui'}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email Address
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={tab === 'admin-claim' ? 'admin@rentkr.com' : 'you@example.com'}
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {tab === 'register' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Country
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    {SUPPORTED_COUNTRIES.filter((c) => c !== 'All Countries').map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    City
                  </label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Karachi, Dubai, London..."
                    className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Account Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as SignupRole)}
                    className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="customer">Customer / Renter</option>
                    <option value="vendor">Vendor / Store Owner</option>
                    <option value="broker">Broker / Agent</option>
                    <option value="driver">Driver / Courier</option>
                    <option value="worker">Service Worker</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 123 4567"
                    className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Password
            </label>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <button type="submit" disabled={busy} className="rk-btn-primary w-full h-11">
            <Lock className="w-4 h-4" />
            {busy
              ? 'Verifying...'
              : tab === 'login'
              ? 'Sign In'
              : tab === 'register'
              ? 'Create Account'
              : 'Claim Admin Access'}
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
            Sessions use signed Bearer tokens held strictly in memory. Passwords are hashed on the server with scrypt.
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
