import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button, Input } from '../components/ui';
import { useApp } from '../context/AppContext';

export const LoginPage: React.FC = () => {
  const { signInDemo, profile, pushToast } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState(profile.email);
  const [password, setPassword] = useState('DemoPass#2027');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    signInDemo({ email: email.trim() });
    pushToast({
      title: 'Signed into Demo Workspace',
      description: remember ? 'Session saved locally in browser storage.' : 'Temporary demo session active.',
      tone: 'success',
    });
    navigate('/dashboard');
  };

  return (
    <AuthLayout title="Sign in to PlacementIQ" subtitle="Access your placement readiness workspace">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@university.edu"
          required
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 pr-10 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-[#0b101b] dark:text-slate-100"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          Keep demo session saved on this browser
        </label>

        {error ? <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p> : null}

        <Button type="submit" className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>
          Sign In
        </Button>

        <Button
          type="button"
          variant="secondary"
          className="w-full"
          onClick={() => {
            signInDemo();
            pushToast({ title: 'Entered Demo Student Account', tone: 'info' });
            navigate('/dashboard');
          }}
        >
          Instant Demo Login ({profile.name})
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
        New to PlacementIQ?{' '}
        <Link to="/register" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
          Create student account
        </Link>
      </p>
    </AuthLayout>
  );
};
