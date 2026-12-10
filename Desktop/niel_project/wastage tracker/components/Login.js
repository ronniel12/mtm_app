'use client';

import { useState } from 'react';
import { ArrowRight, Leaf, LockKeyhole } from 'lucide-react';

export default function Login() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      window.location.reload();
    } catch (error) {
      setError(error.message || 'Unable to sign in.');
      setBusy(false);
    }
  }

  return <main className="login-page">
    <div className="login-brand"><span className="brand-mark"><Leaf size={21} /></span><span>PLAZA PREMIUM <small>LOUNGE</small></span></div>
    <section className="login-card">
      <div className="login-icon"><LockKeyhole size={23} /></div>
      <span className="eyebrow">WELCOME BACK</span>
      <h1>A little less waste.<br /><em>A lot more impact.</em></h1>
      <p>Sign in to your kitchen wastage workspace and make every ingredient count.</p>
      <form onSubmit={submit}>
        <label htmlFor="password">Workspace password</label>
        <input id="password" type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter your password" required autoFocus />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary wide" disabled={busy}>{busy ? 'Signing in…' : 'Sign in to workspace'} <ArrowRight size={17} /></button>
      </form>
    </section>
    <p className="login-footer">PLAZA PREMIUM LOUNGE <span>•</span> KITCHEN OPERATIONS</p>
  </main>;
}
