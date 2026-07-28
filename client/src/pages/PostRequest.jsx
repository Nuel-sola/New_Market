import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

export default function PostRequest() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ category_id: '', description: '', budget_min: '', budget_max: '', event_date: '', area: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => { api.get('/categories').then(setCategories); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.budget_min && form.budget_max && Number(form.budget_min) > Number(form.budget_max)) {
      setError('Minimum budget cannot be greater than maximum budget');
      return;
    }
    try {
      await api.post('/requests', form);
      navigate('/my-requests');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="wrap" style={{ maxWidth: 480 }}>
      <h1 className="brand" style={{ fontSize: 22 }}>Post a Request</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 20 }}>Tell local businesses what you need.</p>

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Category</label>
          <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} required>
            <option value="">Select category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>What do you need?</label>
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required
            placeholder="e.g. Need a mascot dancer for a kids' birthday party, 2 hours." />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div className="field" style={{ flex: 1 }}>
            <label>Budget min ($)</label>
            <input type="number" value={form.budget_min} onChange={(e) => setForm({ ...form, budget_min: e.target.value })} />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <label>Budget max ($)</label>
            <input type="number" value={form.budget_max} onChange={(e) => setForm({ ...form, budget_max: e.target.value })} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div className="field" style={{ flex: 1 }}>
            <label>Event date</label>
            <input type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <label>Area</label>
            <input type="text" placeholder="Brampton" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
          </div>
        </div>
        {error && <p style={{ color: '#C1432E', fontSize: 13 }}>{error}</p>}
        <button type="submit" className="btn btn-primary btn-block">Post Request</button>
      </form>
    </div>
  );
}
