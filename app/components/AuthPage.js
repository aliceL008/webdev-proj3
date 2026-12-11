'use client';

import { useState } from 'react';

export default function AuthPage({ onAuth, loading = false }) {
  const [mode, setMode] = useState('signIn');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <p className="text-sm text-slate-500">Checking your account…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setSubmitting(true);
          setMessage(mode === 'signUp' ? 'Creating your account…' : 'Signing in…');
          try {
            const result = await onAuth({
              mode,
              email: email.trim(),
              password,
              displayName: displayName.trim()
            });
            setPassword('');
            setMessage(
              result?.needsEmailConfirmation
                ? 'Check your email to confirm your account, then sign in.'
                : mode === 'signUp'
                  ? 'Account created. Opening your workspace…'
                  : 'Signed in. Opening your workspace…'
            );
          } catch (error) {
            setMessage(error?.message || 'Authentication failed. Please try again.');
          } finally {
            setSubmitting(false);
          }
        }}
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-5"
      >
        <div>
          <div className="w-9 h-9 rounded-xl bg-[#1D63ED] text-white flex items-center justify-center font-bold mb-4">
            C
          </div>
          <h1 className="text-xl font-semibold text-slate-900">
            {mode === 'signUp' ? 'Create your Cadence account' : 'Sign in to Cadence'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {mode === 'signUp' ? 'Create an account to save your workspace.' : 'Use your email and password to continue.'}
          </p>
        </div>

        {mode === 'signUp' && (
          <label className="block text-sm font-medium text-slate-700">
            Display name
            <input
              required
              autoComplete="name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="mt-1.5 w-full border border-slate-200 rounded-lg px-3 py-2 font-normal"
            />
          </label>
        )}

        <label className="block text-sm font-medium text-slate-700">
          Email
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1.5 w-full border border-slate-200 rounded-lg px-3 py-2 font-normal"
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Password
          <input
            required
            type="password"
            minLength={6}
            autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1.5 w-full border border-slate-200 rounded-lg px-3 py-2 font-normal"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-[#1D63ED] text-white font-medium py-2.5 hover:bg-[#1E40AF] disabled:opacity-50"
        >
          {submitting ? 'Please wait…' : mode === 'signUp' ? 'Create account' : 'Sign in'}
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={async () => {
            setSubmitting(true);
            setMessage('Redirecting to Google…');
            try {
              await onAuth({ mode: 'google' });
            } catch (error) {
              setMessage(error?.message || 'Google sign-in failed.');
              setSubmitting(false);
            }
          }}
          className="w-full rounded-lg border border-slate-200 text-slate-700 font-medium py-2.5 hover:bg-slate-50 disabled:opacity-50"
        >
          Continue with Google
        </button>

        {message && <p role="status" className="text-sm text-slate-600">{message}</p>}

        <button
          type="button"
          onClick={() => {
            setMode(mode === 'signUp' ? 'signIn' : 'signUp');
            setMessage('');
          }}
          className="w-full text-sm text-[#1D63ED] hover:underline"
        >
          {mode === 'signUp' ? 'Already have an account? Sign in' : 'New here? Create an account'}
        </button>
      </form>
    </main>
  );
}
