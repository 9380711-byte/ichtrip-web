import { useEffect, useState } from 'react';
import { requestJson } from '../lib/api';

interface Application {
  id: number; name: string; craft_title: string; city: string; contact: string;
  bio: string | null; status: string; created_at: string;
}

export function Applications() {
  const [rows, setRows] = useState<Application[] | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    requestJson<{applications: Application[]}>('/api/host/applications')
      .then(data => setRows(data.applications)).catch(() => setError('Could not load applications.'));
  }, []);
  async function update(id: number, status: string) {
    setSaving(true); setError('');
    try {
      await requestJson('/api/host/applications/' + id, {method: 'PATCH', body: JSON.stringify({status})});
      setRows(current => current?.map(row => row.id === id ? {...row, status} : row) ?? null);
    } catch { setError('Could not update the status. Please try again.'); }
    finally { setSaving(false); }
  }
  return <section className="grid gap-4">
    <h2 className="font-editorial text-2xl">Host Applications</h2>
    {error && <p role="alert">{error}</p>}
    {!rows && !error && <p>Loading applications…</p>}
    {rows?.length === 0 && <p>No applications yet.</p>}
    {rows?.map(row => <article key={row.id} className="grid gap-2 rounded-xl border p-5 break-words">
      <h3 className="font-semibold">{row.name}</h3>
      <p>{row.craft_title} · {row.city}</p><p>Contact: {row.contact}</p>
      <p className="whitespace-pre-wrap">{row.bio}</p><small>Submitted {row.created_at} UTC</small>
      <label>Status <select value={row.status} disabled={saving} onChange={e => update(row.id, e.target.value)}>
        <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
      </select></label>
    </article>)}
  </section>;
}
