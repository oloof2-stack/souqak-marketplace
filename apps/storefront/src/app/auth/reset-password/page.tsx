'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../../../lib/api';

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const access = params.get('type') === 'recovery' ? params.get('access_token') : null;
    window.history.replaceState(null, '', window.location.pathname);
    Promise.resolve().then(() => {
      if (access) setToken(access);
      else setMessage('رابط الاستعادة غير صالح أو منتهي. اطلب رابطاً جديداً.');
    });
  }, []);
  return <section className="mx-auto max-w-md rounded-2xl border p-6 space-y-4">
    <h1 className="text-xl font-bold">استعادة كلمة المرور</h1>
    {token && !done && <form className="space-y-4" onSubmit={async (event) => {
      event.preventDefault();
      if (password !== confirm) { setMessage('كلمتا المرور غير متطابقتين'); return; }
      setBusy(true);
      try { await api.auth.resetPassword(token, password); setDone(true); setToken(''); setPassword(''); setConfirm(''); setMessage('تم تحديث كلمة المرور. سجّل الدخول من جديد.'); }
      catch { setMessage('تعذر تحديث كلمة المرور. تحقق من صلاحية الرابط.'); }
      finally { setBusy(false); }
    }}>
      <label className="block">كلمة المرور الجديدة<input className="block w-full rounded-lg border p-3" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)} /></label>
      <label className="block">تأكيد كلمة المرور<input className="block w-full rounded-lg border p-3" type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} /></label>
      <button disabled={busy} className="rounded-lg bg-black text-white p-3" type="submit">حفظ كلمة المرور</button>
    </form>}
    <p role="status">{message}</p><Link href="/" className="underline">العودة إلى سوقك</Link>
  </section>;
}
