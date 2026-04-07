"use client";

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function InvitePage({ params }: { params: { token: string } }) {
  const token = params.token;
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    void api<{ email: string; role: string }>(`/auth/invites/${token}`).then((data) => {
      setEmail(data.email);
      setRole(data.role);
    });
  }, [token]);

  async function accept() {
    await api('/auth/invites/accept', {
      method: 'POST',
      body: JSON.stringify({ token, name, password }),
    });
    setMessage('Invite accepted. You can now login on home page.');
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <span className="eyebrow">Invite</span>
        <h1 className="page-title">Accept Invite</h1>
        <p className="muted">{email} • {role}</p>
        <div className="field"><label>Name</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="field"><label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <button className="btn-primary" onClick={accept}>Accept Invite</button>
        {message ? <p className="muted">{message}</p> : null}
      </div>
    </div>
  );
}
