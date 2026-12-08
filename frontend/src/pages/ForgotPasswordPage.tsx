import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button, Input } from '../components/ui';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSent(true);
    setCooldown(30);
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Simulated recovery flow — no outbound emails are sent in demo mode"
    >
      {!sent ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Registered email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@university.edu"
            error={error}
            required
          />
          <Button type="submit" className="w-full" leftIcon={<Mail className="h-4 w-4" />}>
            Simulate Reset Link
          </Button>
        </form>
      ) : (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Reset instructions simulated</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              In production with Supabase Auth, a password recovery link would be sent to{' '}
              <strong className="text-slate-900 dark:text-white">{email}</strong>.
            </p>
          </div>
          <Button
            variant="outline"
            className="w-full"
            disabled={cooldown > 0}
            onClick={() => setCooldown(30)}
          >
            {cooldown > 0 ? `Resend available in ${cooldown}s` : 'Resend Simulated Link'}
          </Button>
        </div>
      )}

      <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
        Remembered your password?{' '}
        <Link to="/login" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
          Return to Sign In
        </Link>
      </p>
    </AuthLayout>
  );
};
