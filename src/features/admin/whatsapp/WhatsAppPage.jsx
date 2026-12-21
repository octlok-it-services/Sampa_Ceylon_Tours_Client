// Sampa Ceylon Tours WhatsApp — connect WhatsApp from the dashboard.
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../config/api.js';

const STATUS_TEXT = {
  not_installed: 'Not installed yet',
  disconnected: 'Not connected',
  starting: 'Starting…',
  qr: 'Scan the QR code',
  ready: 'Connected',
};

export default function WhatsAppPage() {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [testMsg, setTestMsg] = useState('Ayubowan! This is a test message from your Sampa Ceylon Tours website.');
  const [testResult, setTestResult] = useState('');

  const q = useQuery({
    queryKey: ['admin', 'whatsapp', 'status'],
    queryFn: async function () { return (await api.get('/admin/whatsapp/status')).data.data; },
    refetchInterval: 2500,
  });
  const s = q.data || { status: 'starting' };

  async function act(path) {
    setBusy(true);
    try {
      await api.post(path, {});
      await queryClient.invalidateQueries({ queryKey: ['admin', 'whatsapp'] });
    } catch (err) {
      alert('Something went wrong. Check the server terminal.');
    } finally {
      setBusy(false);
    }
  }

  async function sendTest(e) {
    e.preventDefault();
    setBusy(true);
    setTestResult('');
    try {
      await api.post('/admin/whatsapp/test', { phone: testPhone, message: testMsg });
      setTestResult('Sent ✓ — check that phone.');
    } catch (err) {
      const msg = err.response && err.response.data && err.response.data.error && err.response.data.error.message;
      setTestResult(msg || 'Sending failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-white rounded-2xl border border-cream-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-lg font-display text-forest-700">WhatsApp connection</h3>
          <span className={'px-3 py-1 rounded-full text-xs font-semibold ' + (s.status === 'ready' ? 'bg-green-100 text-green-800' : s.status === 'qr' || s.status === 'starting' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600')}>
            {STATUS_TEXT[s.status] || s.status}{s.status === 'ready' && s.me ? ' · ' + s.me : ''}
          </span>
        </div>

        {s.status === 'not_installed' && (
          <div className="text-sm text-charcoal-600 space-y-2">
            <p>The WhatsApp packages are not installed on the server yet. In a terminal:</p>
            <pre className="bg-cream-50 border border-cream-200 rounded-lg p-3 text-xs overflow-x-auto">cd server{'\n'}npm install whatsapp-web.js qrcode</pre>
            <p>Then restart the server and refresh this page.</p>
          </div>
        )}

        {s.status === 'disconnected' && (
          <div className="space-y-3">
            <p className="text-sm text-charcoal-600">Connect the site's WhatsApp number so sign-in links and trip updates can be sent to tourists. Use a separate number for the site if you can.</p>
            {s.error && <p className="text-sm text-red-600">{s.error}</p>}
            <button onClick={function () { act('/admin/whatsapp/connect'); }} disabled={busy} className="btn-primary disabled:opacity-60">
              {busy ? 'Starting…' : 'Connect WhatsApp'}
            </button>
          </div>
        )}

        {(s.status === 'starting' || s.status === 'qr') && (
          <div className="text-center space-y-3">
            {s.qr ? (
              <div>
                <img src={s.qr} alt="WhatsApp QR code" className="mx-auto w-64 h-64 border border-cream-200 rounded-xl" />
                <p className="text-sm text-charcoal-600 mt-3">On the phone: <strong>WhatsApp → Settings → Linked devices → Link a device</strong>, then scan this code.</p>
                <p className="text-xs text-charcoal-400">The code refreshes by itself. Keep this page open until it says Connected.</p>
              </div>
            ) : (
              <p className="text-sm text-charcoal-600">Starting WhatsApp… the QR code will appear here in a few seconds.</p>
            )}
          </div>
        )}

        {s.status === 'ready' && (
          <div className="space-y-3">
            <p className="text-sm text-charcoal-600">The site can now send WhatsApp messages from <strong>{s.me}</strong>. It reconnects by itself after a server restart.</p>
            <button onClick={function () { if (window.confirm('Disconnect WhatsApp from the site?')) act('/admin/whatsapp/disconnect'); }} disabled={busy} className="px-4 py-2 rounded-full border border-cream-300 text-charcoal-600 font-medium disabled:opacity-60">
              Disconnect
            </button>
          </div>
        )}
      </div>

      {s.status === 'ready' && (
        <form onSubmit={sendTest} className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
          <h3 className="text-lg font-display text-forest-700">Send a test message</h3>
          <div>
            <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Phone (international format)</label>
            <input required value={testPhone} onChange={function (e) { setTestPhone(e.target.value); }} className="input-base w-full" placeholder="+94771234567" />
          </div>
          <div>
            <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Message</label>
            <textarea value={testMsg} onChange={function (e) { setTestMsg(e.target.value); }} rows={2} className="input-base w-full" />
          </div>
          {testResult && <p className="text-sm text-charcoal-700">{testResult}</p>}
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">{busy ? 'Sending…' : 'Send test'}</button>
        </form>
      )}
    </div>
  );
}
