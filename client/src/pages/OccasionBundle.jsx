import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

export default function OccasionBundle() {
  const [occasions, setOccasions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [area, setArea] = useState('');
  const [bundle, setBundle] = useState(null);
  const [swapped, setSwapped] = useState({}); // { categoryId: businessObject }

  useEffect(() => { api.get('/occasions').then(setOccasions); }, []);

  const loadBundle = async (occasionId) => {
    setSelected(occasionId);
    const params = new URLSearchParams();
    if (area) params.set('area', area);
    const data = await api.get(`/occasions/${occasionId}/bundle?${params.toString()}`);
    setBundle(data);
    setSwapped({});
  };

  return (
    <div className="wrap">
      <h1 className="brand" style={{ fontSize: 22, marginBottom: 6 }}>Occasion Bundles</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 20 }}>Pick an occasion — we'll suggest top-rated vendors for it.</p>

      <div className="field" style={{ maxWidth: 300 }}>
        <label>Area (optional)</label>
        <input placeholder="e.g. Brampton" value={area} onChange={(e) => setArea(e.target.value)} />
      </div>

      <div className="chip-row">
        {occasions.map((o) => (
          <span key={o.id} className={`chip ${selected === o.id ? 'on' : ''}`} onClick={() => loadBundle(o.id)}>
            {o.name}
          </span>
        ))}
      </div>

      {bundle && (
        <div style={{ marginTop: 20 }}>
          {bundle.bundle.map(({ category, top_pick, alternatives }) => {
            const shown = swapped[category.id] || top_pick;
            return (
              <div key={category.id} style={{ marginBottom: 20 }}>
                <p style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, textTransform: 'uppercase', color: 'var(--muted)' }}>
                  {category.icon} {category.name}
                </p>
                {shown ? (
                  <div className="card">
                    <Link to={`/business/${shown.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                      <strong>{shown.name}</strong>
                      <span className="stars" style={{ marginLeft: 8 }}>★ {Number(shown.avg_rating || 0).toFixed(1)} ({shown.review_count || 0})</span>
                    </Link>
                    {alternatives.length > 0 && (
                      <div style={{ marginTop: 6 }}>
                        {alternatives.filter((a) => a.id !== shown.id).map((alt) => (
                          <span
                            key={alt.id}
                            style={{ fontSize: 11, textDecoration: 'underline', color: 'var(--primary)', cursor: 'pointer', marginRight: 10 }}
                            onClick={() => setSwapped({ ...swapped, [category.id]: alt })}
                          >
                            Swap to {alt.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="empty-state">No approved businesses in this category/area yet.</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
