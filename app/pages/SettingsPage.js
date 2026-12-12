'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  Home,
  Table2,
  Calendar as CalendarIcon,
  Users,
  MessageSquare,
  Bell,
  Settings,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  Sparkles,
  X,
  Trash2,
  Edit3,
  Link2,
  Paperclip,
  Video,
  Repeat,
  Send,
  SlidersHorizontal,
  Eye,
  EyeOff,
  ExternalLink,
  Copy,
  UserPlus,
  CalendarPlus,
  Shield,
  Keyboard,
  RefreshCw,
  FolderKanban,
  MoreHorizontal,
  GripVertical,
  ArrowRight,
  Menu,
  Layers,
  Info,
  Undo2,
  Command,
  ListFilter
} from 'lucide-react';

const STATUSES = ['To do', 'In progress', 'Waiting on', 'Done'];
const PRIORITIES = ['Urgent', 'High', 'Medium', 'Low'];
const RECURRENCE_OPTIONS = ['One-time', 'Daily', 'Weekly', 'Monthly'];
const DEFAULT_PROJECTS = ['Product Core', 'Operations', 'Design & Brand', 'Engineering'];

const STATUS_STYLES = {
  'To do': 'bg-slate-100 text-slate-700 border-slate-200',
  'In progress': 'bg-blue-50 text-[#1D63ED] border-blue-200',
  'Waiting on': 'bg-amber-50 text-amber-800 border-amber-200',
  Done: 'bg-emerald-50 text-emerald-700 border-emerald-200'
};

const PRIORITY_STYLES = {
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  High: 'bg-amber-50 text-amber-800 border-amber-200',
  Medium: 'bg-slate-100 text-slate-700 border-slate-200',
  Low: 'bg-slate-50 text-slate-500 border-slate-200'
};

function getLocalISODate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return 'No date';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatTime12h(time24) {
  if (!time24) return '5:00 PM';
  const [hRaw, mRaw] = time24.split(':').map(Number);
  if (Number.isNaN(hRaw)) return time24;
  const suffix = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12}:${String(mRaw || 0).padStart(2, '0')} ${suffix}`;
}

function isDueToday(task) {
  if (!task || task.status === 'Done') return false;
  return task.deadline === getLocalISODate(0);
}

function isOverdue(task) {
  if (!task || task.status === 'Done' || !task.deadline) return false;
  const today = getLocalISODate(0);
  if (task.deadline < today) return true;
  if (task.deadline === today && task.deadlineTime) {
    const now = new Date();
    const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return task.deadlineTime < nowHHMM;
  }
  return false;
}

// ============================================================================
// ADD TASK COMPOSER CARD (METADATA & DOCS AT TOP, FREEFORM INPUTS BELOW)
// ============================================================================

export function SettingsView({
  user,
  isGuest,
  guestMigrationError,
  userProfile,
  supabaseConnected,
  onSaveProfile,
  onAuth,
  onSignOut
}) {
  const [displayName, setDisplayName] = useState(userProfile?.displayName || user?.displayName || 'My Account');
  const [loginEmail, setLoginEmail] = useState(user?.email || '');
  const [loginPassword, setLoginPassword] = useState('');
  const [authMode, setAuthMode] = useState('signIn');
  const [authStatus, setAuthStatus] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  return (
    <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-semibold text-slate-900">Workspace Settings & Auth</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Backend mode: {isGuest ? 'Guest · saved on this device' : supabaseConnected ? 'Supabase Auth' : 'Local Preview'} · User:{' '}
          {user?.displayName || userProfile?.displayName || 'My Account'} ({user?.email || 'guest'})
        </p>
      </div>

      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 text-xs">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Account</h2>
          <p className="text-slate-500 mt-0.5">
            {isGuest
              ? 'Your work is saved on this device. Sign in or create an account to save it to your account.'
              : supabaseConnected
                ? 'Sign in or create an account with Supabase Auth.'
                : 'Add your Supabase URL and public key to .env.local to enable account authentication.'}
          </p>
        </div>

        {guestMigrationError && (
          <p role="alert" className="text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
            {guestMigrationError}
          </p>
        )}

        {user?.email ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
              Signed in as {user.email}
            </span>
            <button
              type="button"
              disabled={isSigningOut}
              onClick={async () => {
                setIsSigningOut(true);
                setAuthStatus('');
                try {
                  await onSignOut();
                } catch (err) {
                  setAuthStatus(err?.message || 'Sign-out failed.');
                } finally {
                  setIsSigningOut(false);
                }
              }}
              className="px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {isSigningOut ? 'Signing out…' : 'Sign out'}
            </button>
            {authStatus && <span className="text-rose-600 font-medium">{authStatus}</span>}
          </div>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthStatus(authMode === 'signUp' ? 'Creating account…' : 'Signing in…');
              try {
                const result = await onAuth({
                  mode: authMode,
                  email: loginEmail.trim(),
                  password: loginPassword,
                  displayName: displayName.trim()
                });
                setLoginPassword('');
                setAuthStatus(
                  result?.needsEmailConfirmation
                    ? 'Check your email to confirm your account, then sign in.'
                    : authMode === 'signUp'
                      ? 'Account created and signed in.'
                      : 'Signed in successfully.'
                );
              } catch (err) {
                setAuthStatus(err?.message || 'Authentication failed.');
              }
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {authMode === 'signUp' && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Display name</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-900"
                  />
                </div>
              )}
              <div>
                <label className="block font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={authMode === 'signUp' ? 'new-password' : 'current-password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-900"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={!supabaseConnected}
                className="px-4 py-2 rounded-lg bg-[#1D63ED] text-white font-medium hover:bg-[#1E40AF] disabled:opacity-50"
              >
                {authMode === 'signUp' ? 'Create account' : 'Sign in'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'signUp' ? 'signIn' : 'signUp');
                  setAuthStatus('');
                }}
                className="text-[#1D63ED] hover:underline"
              >
                {authMode === 'signUp' ? 'I already have an account' : 'Create an account'}
              </button>
            </div>
            {supabaseConnected && (
              <button
                type="button"
                onClick={async () => {
                  setAuthStatus('Redirecting to Google…');
                  try {
                    await onAuth({ mode: 'google' });
                  } catch (error) {
                    setAuthStatus(error?.message || 'Google sign-in failed.');
                  }
                }}
                className="w-full rounded-lg border border-slate-200 text-slate-700 font-medium py-2.5 hover:bg-slate-50"
              >
                Continue with Google
              </button>
            )}
            {authStatus && <p className="text-slate-600 font-medium">{authStatus}</p>}
          </form>
        )}
      </section>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await onSaveProfile({ ...userProfile, displayName: displayName.trim() || 'My Account' });
          setSavedNotice(true);
          setTimeout(() => setSavedNotice(false), 1800);
        }}
        className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 text-xs"
      >
        <div>
          <label className="block font-medium text-slate-700 mb-1">Display Name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full max-w-sm border border-slate-200 rounded-lg px-3 py-2 text-slate-900"
          />
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1D63ED] text-white font-medium hover:bg-[#1E40AF]"
          >
            Save changes
          </button>
          {savedNotice && <span className="text-emerald-600 font-medium">Saved</span>}
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION SHELL
// ============================================================================
