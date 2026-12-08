import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout';
import { Button, Input, Select } from '../components/ui';
import { useApp } from '../context/AppContext';
import { TargetRole } from '../types';

export const RegisterPage: React.FC = () => {
  const { signInDemo, pushToast } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [college, setCollege] = useState('');
  const [graduationYear, setGraduationYear] = useState('2027');
  const [targetRole, setTargetRole] = useState<TargetRole>('Full-Stack Engineer');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  }, [password]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!email.includes('@')) {
      setError('Enter a valid college or personal email.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    signInDemo({
      name: name.trim(),
      email: email.trim(),
      college: college.trim() || 'Demo Engineering Institute',
      graduationYear: Number(graduationYear) || 2027,
      targetRole,
    });
    pushToast({
      title: 'Demo student profile initialized',
      description: `Configured workspace for ${targetRole}`,
      tone: 'success',
    });
    navigate('/dashboard');
  };

  return (
    <AuthLayout title="Create your student account" subtitle="Set up your PlacementIQ prep baseline in under a minute">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <Input
          label="Full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Aarav Sharma"
          required
        />
        <Input
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="aarav@college.edu"
          required
        />
        <Input
          label="College / University"
          value={college}
          onChange={(e) => setCollege(e.target.value)}
          placeholder="e.g. NIT Surathkal"
        />

        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Graduation Year"
            value={graduationYear}
            onChange={(e) => setGraduationYear(e.target.value)}
          >
            <option value="2026">2026</option>
            <option value="2027">2027</option>
            <option value="2028">2028</option>
            <option value="2029">2029</option>
          </Select>

          <Select
            label="Target Role"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value as TargetRole)}
          >
            <option value="Full-Stack Engineer">Full-Stack Engineer</option>
            <option value="Backend Engineer">Backend Engineer</option>
            <option value="SDE-1 (Product)">SDE-1 (Product)</option>
            <option value="Data & ML Engineer">Data & ML Engineer</option>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            required
          />
          {password ? (
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={`h-1 flex-1 rounded-full ${
                    strength >= step
                      ? strength >= 3
                        ? 'bg-emerald-500'
                        : 'bg-amber-500'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
              ))}
              <span className="ml-1 text-[10px] text-slate-500 dark:text-slate-400">
                {strength <= 1 ? 'Weak' : strength === 2 ? 'Fair' : strength === 3 ? 'Good' : 'Strong'}
              </span>
            </div>
          ) : null}
        </div>

        <Input
          label="Confirm password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter password"
          required
        />

        {error ? <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p> : null}

        <Button type="submit" className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>
          Create Account & Enter Workspace
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
        Already registered?{' '}
        <Link to="/login" className="font-medium text-blue-600 hover:underline dark:text-blue-400">
          Sign in instead
        </Link>
      </p>
    </AuthLayout>
  );
};
