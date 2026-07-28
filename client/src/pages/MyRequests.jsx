import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

export default function MyRequests() {
  const [requests, setRequests] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [detail, setDetail] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [error, setError] = useState('');

  const loadAll = () => api.get('/requests/mine').then(setRequests);
  useEffect(() => { loadAll(); }, []);

  const toggleExpand = async (id) => {
    if (expanded === id) { setExpanded(null); return; }
    const data = await api.get(`/requests/${id}`);
    setDetail(data);
    setExpanded(id);
  };

  const acceptOffer = async (requestId, offerId) => {
    await api.patch(`/requests/${requestId}/close`, { accepted_offer_id: offerId });
    loadAll();
    setExpanded(null);
  };

  const startEdit = (r) => {
    setEditingId(r.id);
    setEditForm({ description: r.description, budget_min: r.budget_min || '', budget_max: r.budget_max || '', area: r.area || '', event_date: r.event_date ? r.event_date.slice(0, 10) : '' });
    setError('');
  };

  const saveEdit = async (id) => {
    setError('');
    try {
      await api.patch(`/requests/${id}`, editForm);
      setEditingId(null);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteRequest = async (id) => {
    if (!window.confirm('Delete this request? This cannot be undone.')) return;
    try {
      await api.del(`/requests/${id}`);
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="wrap">
      <h1 className="brand" style={{ fontSize: 22, marginBottom: 20 }}>My Requests</h1>
      {requests.length === 0 ? (
        <div className="empty-state">
          <p>You haven't posted a request yet.</p>
          <Link to="/post" className="btn btn-primary" style={{ marginTop: 10 }}>Post a Request</Link>
        </div>
      ) : (
        requests.map((r) => (
          <div key={r.id} className="card fade-in">
            {editingId === r.id ? (
              <div>
                <div className="field">
                  <label>Description</label>
                  <textarea rows={2} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <div className="field" style={{ flex: 1 }}>
                    <label>Budget min</label>
                    <input type="number" value={editForm.budget_min} onChange={(e) => setEditForm({ ...editForm, budget_min: e.target.value })} />
                  </div>
                  <div className="field" style={{ flex: 1 }}>
                    <label>Budget max</label>
                    <input type="number" value={editForm.budget_max} onChange={(e) => setEditForm({ ...editForm, budget_max: e.target.value })} />
                  </div>
                </div>
                <div className="field">
                  <label>Area</label>
                  <input value={editForm.area} onChange={(e) => setEditForm({ ...editForm, area: e.target.value })} />
                </div>
                {error && <p style={{ color: '#C1432E', fontSize: 13 }}>{error}</p>}
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className="btn btn-primary" onClick={() => saveEdit(r.id)}>Save</span>
                  <span className="btn btn-outline" onClick={() => setEditingId(null)}>Cancel</span>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span className="tag">{r.category_name}</span>
                    <p style={{ margin: '8px 0 4px' }}>{r.description}</p>
                    <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                      {r.status.toUpperCase()} · {r.area || 'No area set'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {r.status === 'open' && (
                      <>
                        <span className="btn btn-outline" onClick={() => startEdit(r)}>Edit</span>
                        <span className="btn btn-outline" onClick={() => deleteRequest(r.id)}>Delete</span>
                      </>
                    )}
                    <span className="btn btn-outline" onClick={() => toggleExpand(r.id)}>
                      {expanded === r.id ? 'Hide Offers' : 'View Offers'}
                    </span>
                  </div>
                </div>

                {expanded === r.id && detail && (
                  <div style={{ marginTop: 14, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
                    {detail.offers.length === 0 ? (
                      <p className="empty-state">No offers yet — businesses are still browsing.</p>
                    ) : (
                      detail.offers.map((o) => (
                        <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                          <div>
                            <strong>{o.business_name}</strong> — ${o.price}
                            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>{o.message}</p>
                          </div>
                          {r.status === 'open' && (
                            <span className="btn btn-primary" onClick={() => acceptOffer(r.id, o.id)}>Accept</span>
                          )}
                          {o.status === 'accepted' && <span className="tag" style={{ background: '#1B4B43' }}>Accepted</span>}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        ))
      )}
    </div>
  );
}
