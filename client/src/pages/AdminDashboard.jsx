import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

export default function AdminDashboard() {
  const [tab, setTab] = useState('approvals');
  const navigate = useNavigate();

  return (
    <div className="wrap">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 className="brand" style={{ fontSize: 22, margin: 0 }}>Admin Dashboard</h1>
        <span className="btn btn-outline" onClick={() => navigate('/')}>View as Customer</span>
      </div>

      <div className="chip-row">
        <span className={`chip ${tab === 'approvals' ? 'on' : ''}`} onClick={() => setTab('approvals')}>Approvals</span>
        <span className={`chip ${tab === 'all' ? 'on' : ''}`} onClick={() => setTab('all')}>All Businesses</span>
        <span className={`chip ${tab === 'categories' ? 'on' : ''}`} onClick={() => setTab('categories')}>Categories</span>
        <span className={`chip ${tab === 'featured' ? 'on' : ''}`} onClick={() => setTab('featured')}>Featured</span>
        <span className={`chip ${tab === 'reports' ? 'on' : ''}`} onClick={() => setTab('reports')}>Reports</span>
      </div>

      {tab === 'approvals' && <ApprovalsTab />}
      {tab === 'all' && <AllBusinessesTab />}
      {tab === 'categories' && <CategoriesTab />}
      {tab === 'featured' && <FeaturedTab />}
      {tab === 'reports' && <ReportsTab />}
    </div>
  );
}

function ApprovalsTab() {
  const [pending, setPending] = useState([]);
  const load = () => api.get('/businesses/pending').then(setPending);
  useEffect(() => {
    load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, []);

  const decide = async (id, status) => {
    await api.patch(`/businesses/${id}/approve`, { status });
    load();
  };

  return (
    <div>
      {pending.length === 0 ? (
        <p className="empty-state">No pending businesses — you're all caught up.</p>
      ) : (
        pending.map((b) => (
          <div key={b.id} className="card fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <strong style={{ fontSize: 15 }}>{b.name}</strong>{' '}
                <span className="tag">{b.category_name}</span>
              </div>
              <span className="tag" style={{ background: '#D9A63C', color: 'var(--ink)' }}>PENDING</span>
            </div>
            <p style={{ fontSize: 13, margin: '8px 0' }}>{b.description || <em>No description provided</em>}</p>
            <p style={{ fontSize: 12, color: 'var(--muted)', margin: '0 0 10px' }}>
              📍 {b.area || 'No area set'} &nbsp;·&nbsp; 📞 {b.phone || '—'} &nbsp;·&nbsp; WhatsApp: {b.whatsapp || '—'}
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <span className="btn btn-primary" onClick={() => decide(b.id, 'approved')}>Approve</span>
              <span className="btn btn-outline" onClick={() => decide(b.id, 'rejected')}>Reject</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function AllBusinessesTab() {
  const [businesses, setBusinesses] = useState([]);
  const load = () => api.get('/businesses/all').then(setBusinesses);
  useEffect(() => {
    load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, []);

  const statusColor = { pending: '#D9A63C', approved: '#1B4B43', rejected: '#C1432E' };

  return (
    <div>
      <p style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 14 }}>
        Every business regardless of status — this is the full picture the Approvals queue doesn't show once something's been decided on.
      </p>
      {businesses.length === 0 ? (
        <p className="empty-state">No businesses have signed up yet.</p>
      ) : (
        businesses.map((b) => (
          <div key={b.id} className="card fade-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <strong>{b.name}</strong> <span className="tag">{b.category_name}</span>
              <p style={{ fontSize: 12, color: 'var(--muted)', margin: '4px 0 0' }}>{b.area || 'No area set'}</p>
            </div>
            <span className="tag" style={{ background: statusColor[b.status] || 'var(--plum)' }}>{b.status.toUpperCase()}</span>
          </div>
        ))
      )}
    </div>
  );
}

function CategoriesTab() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🛠️');
  const load = () => api.get('/categories/all').then(setCategories);
  useEffect(() => { load(); }, []);

  const toggle = async (cat) => {
    await api.patch(`/categories/${cat.id}`, { status: cat.status === 'active' ? 'inactive' : 'active' });
    load();
  };

  const addCategory = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.post('/categories', { name, icon });
    setName('');
    setIcon('🛠️');
    load();
  };

  return (
    <div>
      {categories.map((c) => (
        <div key={c.id} className="card fade-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px' }}>
          <span>{c.icon} {c.name}</span>
          <span className={`btn ${c.status === 'active' ? 'btn-primary' : 'btn-outline'}`} onClick={() => toggle(c)}>
            {c.status === 'active' ? 'Active' : 'Inactive'}
          </span>
        </div>
      ))}
      <form onSubmit={addCategory} style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <input placeholder="Icon (emoji)" value={icon} onChange={(e) => setIcon(e.target.value)} style={{ width: 70, border: '2px solid var(--ink)', borderRadius: 6, padding: 8 }} />
        <input placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} style={{ flex: 1, border: '2px solid var(--ink)', borderRadius: 6, padding: 8 }} />
        <button type="submit" className="btn btn-primary">Add</button>
      </form>
    </div>
  );
}

function FeaturedTab() {
  const [businesses, setBusinesses] = useState([]);
  const load = () => api.get('/businesses/all').then(setBusinesses);
  useEffect(() => { load(); }, []);

  const feature = async (id, days) => {
    await api.patch(`/businesses/${id}/feature`, { days });
    load();
  };

  return (
    <div>
      <p style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 14 }}>
        Manually feature a business (cold-start fallback before organic ratings build up).
      </p>
      {businesses.map((b) => (
        <div key={b.id} className="card fade-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{b.name} <span className="tag">{b.category_name}</span></span>
          <div style={{ display: 'flex', gap: 6 }}>
            <span className="btn btn-primary" onClick={() => feature(b.id, 30)}>Feature 30d</span>
            <span className="btn btn-outline" onClick={() => feature(b.id, null)}>Unfeature</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function ReportsTab() {
  const [reports, setReports] = useState([]);
  const load = () => api.get('/reports').then(setReports);
  useEffect(() => { load(); }, []);

  const decide = async (id, status) => {
    await api.patch(`/reports/${id}`, { status });
    load();
  };

  const statusColor = { open: '#D9A63C', resolved: '#1B4B43', dismissed: 'var(--muted)' };

  return (
    <div>
      {reports.length === 0 ? (
        <p className="empty-state">No reports filed — nothing flagged yet.</p>
      ) : (
        reports.map((r) => (
          <div key={r.id} className="card fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="tag">{r.target_type === 'support' ? '📩 SUPPORT MESSAGE' : `${r.target_type.toUpperCase()} #${r.target_id}`}</span>
              <span className="tag" style={{ background: statusColor[r.status] }}>{r.status.toUpperCase()}</span>
            </div>
            <p style={{ fontSize: 13, margin: '8px 0', whiteSpace: 'pre-wrap' }}>{r.reason}</p>
            <p style={{ fontSize: 11, color: 'var(--muted)', margin: '0 0 10px' }}>Reported by {r.reporter_email}</p>
            {r.status === 'open' && (
              <div style={{ display: 'flex', gap: 8 }}>
                <span className="btn btn-primary" onClick={() => decide(r.id, 'resolved')}>Mark Resolved</span>
                <span className="btn btn-outline" onClick={() => decide(r.id, 'dismissed')}>Dismiss</span>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
