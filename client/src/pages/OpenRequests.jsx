import { useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';

export default function OpenRequests() {
  const [requests, setRequests] = useState([]);
  const [offerForm, setOfferForm] = useState({});
  const [sentIds, setSentIds] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback((targetPage = 1, append = false) => {
    setLoading(true);
    api.get(`/requests?page=${targetPage}&limit=10`)
      .then((res) => {
        setRequests((prev) => (append ? [...prev, ...res.data] : res.data));
        setHasMore(res.hasMore);
        setPage(targetPage);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(1, false); }, [load]);

  const submitOffer = async (requestId) => {
    const { price, message } = offerForm[requestId] || {};
    if (!price) return;
    try {
      await api.post(`/requests/${requestId}/offers`, { price, message });
      setSentIds([...sentIds, requestId]);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="wrap">
      <h1 className="brand" style={{ fontSize: 22, marginBottom: 6 }}>Open Requests</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 20 }}>Requests matching your category. Send an offer to get noticed.</p>

      {requests.length === 0 && !loading ? (
        <p className="empty-state">No open requests right now — check back soon.</p>
      ) : (
        <>
          {requests.map((r) => (
            <div key={r.id} className="card fade-in">
              <span className="tag">{r.category_name}</span>
              <p style={{ margin: '8px 0 4px' }}>{r.description}</p>
              <p style={{ fontSize: 12, color: 'var(--muted)', margin: 0 }}>
                Budget: ${r.budget_min || '?'}–${r.budget_max || '?'} · {r.area || 'Area not set'}
                {r.event_date && ` · ${new Date(r.event_date).toLocaleDateString()}`}
              </p>

              {sentIds.includes(r.id) ? (
                <p style={{ color: '#1B4B43', fontWeight: 600, fontSize: 13, marginTop: 10 }}>Offer sent ✓</p>
              ) : (
                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  <input
                    type="number"
                    placeholder="Your price ($)"
                    style={{ border: '2px solid var(--ink)', borderRadius: 6, padding: 8, width: 130 }}
                    onChange={(e) => setOfferForm({ ...offerForm, [r.id]: { ...offerForm[r.id], price: e.target.value } })}
                  />
                  <input
                    type="text"
                    placeholder="Short message"
                    style={{ border: '2px solid var(--ink)', borderRadius: 6, padding: 8, flex: 1, minWidth: 160 }}
                    onChange={(e) => setOfferForm({ ...offerForm, [r.id]: { ...offerForm[r.id], message: e.target.value } })}
                  />
                  <span className="btn btn-primary" onClick={() => submitOffer(r.id)}>Send Offer</span>
                </div>
              )}
            </div>
          ))}
          {hasMore && (
            <div style={{ textAlign: 'center', margin: '20px 0' }}>
              <span className="btn btn-outline" onClick={() => load(page + 1, true)}>
                {loading ? 'Loading...' : 'Load More'}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
