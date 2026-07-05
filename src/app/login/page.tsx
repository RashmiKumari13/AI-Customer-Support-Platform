'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Terminal, ShieldAlert, Sparkles, Key } from 'lucide-react';
import styles from './login.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // If already logged in, redirect to dashboard
  useEffect(() => {
    const token = localStorage.getItem('supportai_admin_token');
    if (token) {
      router.push('/dashboard');
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      // Store in localStorage
      localStorage.setItem('supportai_admin_token', data.token);
      localStorage.setItem('supportai_admin_user', JSON.stringify(data.user));

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleSeedLogin = () => {
    setEmail('admin@support.com');
    setPassword('adminpassword123');
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.backgroundGlow} />
      <div className={styles.backgroundGlow2} />
      
      <div className={`${styles.card} glass glass-hover`}>
        <div className={styles.header}>
          <div className={`${styles.logo} gradient-text`}>
            <Sparkles className="text-indigo-400" />
            <span>SupportAI Hub</span>
          </div>
          <span className={styles.subtitle}>AI SaaS Customer Support Center</span>
        </div>

        {error && (
          <div className={styles.errorBanner}>
            <ShieldAlert size={16} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label htmlFor="email">Agent Email</label>
            <input
              type="email"
              id="email"
              placeholder="name@support.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className={`${styles.submitBtn} btn btn-primary`}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In as Agent'}
          </button>
        </form>

        <div className={styles.divider}>Or evaluation login</div>

        <button
          onClick={handleSeedLogin}
          className={`${styles.demoBtn} btn btn-secondary`}
        >
          <Key size={14} />
          <span>Prefill Admin Credentials</span>
        </button>

        <p style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Want to test the customer widget? Go to the{' '}
          <Link href="/demo" style={{ color: 'var(--primary)', textDecoration: 'underline' }}>
            Storefront Demo
          </Link>
        </p>
      </div>
    </div>
  );
}
