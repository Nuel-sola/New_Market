import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { BusinessCardSkeleton } from '../components/Skeleton';

export default function Browse() {
  const [categories, setCategories] = useState([]);
  const [regions, setRegions] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeRegion, setActiveRegion] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/regions')]).then(([cats, regs]) => {
      setCategories(cats);
      setRegions(regs);
    });
  }, []);

  const loadBusinesses = useCallback((targetPage = 1, append = false) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (activeCategory) params.set('category_id', activeCategory);
    if (activeRegion) params.set('region_id', activeRegion);
    params.set('page', targetPage);
    params.set('limit', 12);
    api.get(`/businesses?${params.toString()}`)
      .then((res) => {
        setBusinesses((prev) => (append ? [...prev, ...res.data] : res.data));
        setHasMore(res.hasMore);
        setPage(targetPage);
      })
      .finally(() => setLoading(false));
  }, [activeCategory, activeRegion]);

  useEffect(() => { loadBusinesses(1, false); }, [loadBusinesses]);

  // Refetch when the tab regains focus -- catches changes made elsewhere
  // (e.g. admin approving a business in another tab) without a full reload.
  useEffect(() => {
    const onFocus = () => loadBusinesses(1, false);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadBusinesses]);

  return (
    <div className="wrap">
      <div className="hero">
        <h1>Find real African craft &amp; culture, near you.</h1>
        <p>Mascot dancers, tailors, MCs, hair stylists &amp; more.</p>
      </div>

      <div className="chip-row">
        <span className={`chip ${!activeRegion ? 'on' : ''}`} onClick={() => setActiveRegion(null)}>All Regions</span>
        {regions.map((r) => (
          <span key={r.id} className={`chip ${activeRegion === r.id ? 'on' : ''}`} onClick={() => setActiveRegion(r.id)}>
            {r.name}
          </span>
        ))}
      </div>

      <h3 className="brand" style={{ fontSize: 15, marginBottom: 12 }}>Browse by Craft</h3>
      <div className="chip-row">
        <span className={`chip ${!activeCategory ? 'on' : ''}`} onClick={() => setActiveCategory(null)}>All</span>
        {categories.map((c, i) => (
          <span
            key={c.id}
            className={`chip fade-in ${activeCategory === c.id ? 'on' : ''}`}
            style={{ animationDelay: `${i * 0.05}s` }}
            onClick={() => setActiveCategory(c.id)}
          >
            {c.icon} {c.name}
          </span>
        ))}
      </div>

      <h3 className="brand" style={{ fontSize: 15, margin: '24px 0 12px' }}>Businesses</h3>
      {loading && businesses.length === 0 ? (
        <div className="grid-3">
          {[1, 2, 3].map((i) => <BusinessCardSkeleton key={i} />)}
        </div>
      ) : businesses.length === 0 ? (
        <div className="empty-state">
          <p>No businesses match yet — try a different filter.</p>
          <Link to="/login" className="btn btn-primary" style={{ marginTop: 10 }}>List Your Business</Link>
        </div>
      ) : (
        <>
          <div className="grid-3">
            {businesses.map((b, i) => (
              <Link key={b.id} to={`/business/${b.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="card fade-in" style={{ animationDelay: `${Math.min(i, 8) * 0.06}s` }}>
                  <span className="tag" style={{ marginBottom: 8 }}>{b.category_icon} {b.category_name}</span>
                  <h4 style={{ margin: '8px 0 4px' }}>{b.name}</h4>
                  <p style={{ fontSize: 12.5, color: 'var(--muted)', margin: '0 0 8px' }}>{b.area || 'Toronto area'}</p>
                  <span className="stars">★ {Number(b.avg_rating || 0).toFixed(1)} ({b.review_count || 0})</span>
                </div>
              </Link>
            ))}
          </div>
          {hasMore && (
            <div style={{ textAlign: 'center', margin: '20px 0' }}>
              <span className="btn btn-outline" onClick={() => loadBusinesses(page + 1, true)}>
                {loading ? 'Loading...' : 'Load More'}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
