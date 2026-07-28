import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function BusinessProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [business, setBusiness] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewable, setReviewable] = useState([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSent, setReportSent] = useState(false);

  const load = () => {
    api.get(`/businesses/${id}`).then(setBusiness);
    api.get(`/reviews/business/${id}`).then(setReviews);
    if (user?.role === 'consumer') {
      api.get(`/businesses/${id}/reviewable`).then((rows) => {
        setReviewable(rows);
        if (rows.length > 0) setSelectedRequestId(rows[0].id);
      });
    }
  };

  useEffect(load, [id, user]);

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewError('');
    if (!selectedRequestId) {
      setReviewError('Select which completed request this review is for');
      return;
    }
    try {
      await api.post('/reviews', { business_id: Number(id), request_id: Number(selectedRequestId), rating, comment });
      setShowReviewForm(false);
      setComment('');
      load();
    } catch (err) {
      setReviewError(err.message);
    }
  };

  const submitReport = async (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    await api.post('/reports', { target_type: 'business', target_id: Number(id), reason: reportReason });
    setReportSent(true);
    setReportReason('');
  };

  if (!business) return <p className="empty-state">Loading...</p>;

  return (
    <div className="wrap">
      <Link to="/" style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: 'var(--muted)' }}>&larr; Back to Browse</Link>

      <div style={{ display: 'flex', gap: 6, margin: '16px 0' }}>
        {business.media.length > 0 ? (
          business.media.map((m) => (
            <div key={m.id} style={{ flex: 1, height: 220, borderRadius: 8, border: '2px solid var(--ink)', overflow: 'hidden', position: 'relative' }}>
              {m.type === 'video' ? (
                <video src={`http://localhost:5000${m.url}`} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <img src={`http://localhost:5000${m.url}`} alt={business.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              )}
            </div>
          ))
        ) : (
          <div style={{ width: '100%', height: 220, background: 'var(--plum)', borderRadius: 8, border: '2px solid var(--ink)' }} />
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 className="brand" style={{ fontSize: 24, margin: '0 0 6px' }}>{business.name}</h1>
          <span className="tag" style={{ marginBottom: 10 }}>{business.category_icon} {business.category_name}</span>
        </div>
        {user && (
          <span style={{ fontSize: 11, color: 'var(--muted)', textDecoration: 'underline', cursor: 'pointer' }} onClick={() => setShowReportForm(!showReportForm)}>
            Report
          </span>
        )}
      </div>
      <AnimatedStars rating={Number(business.avg_rating || 0)} count={business.review_count || 0} />

      {showReportForm && (
        <div className="card" style={{ maxWidth: 400 }}>
          {reportSent ? (
            <p style={{ fontSize: 13, color: '#1B4B43', margin: 0 }}>Thanks — our team will take a look.</p>
          ) : (
            <form onSubmit={submitReport}>
              <div className="field">
                <label>Why are you reporting this business?</label>
                <textarea rows={2} value={reportReason} onChange={(e) => setReportReason(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-outline">Submit Report</button>
            </form>
          )}
        </div>
      )}

      {business.region_name && (
        <p style={{ fontSize: 12.5, color: 'var(--muted)', border: '2px solid var(--ink)', display: 'inline-block', padding: '5px 12px', borderRadius: 6, marginBottom: 16 }}>
          🌍 {business.region_name} style specialist · {business.area}
        </p>
      )}

      <p style={{ fontSize: 14, lineHeight: 1.6, margin: '10px 0 20px' }}>{business.description}</p>

      <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' }}>
        {business.whatsapp && (
          <a className="btn" style={{ background: '#1B4B43', color: '#fff' }} href={`https://wa.me/${business.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>
        )}
        {business.phone && (
          <a className="btn" style={{ background: 'var(--ink)', color: '#fff' }} href={`tel:${business.phone}`}>Call</a>
        )}
        {user?.role === 'consumer' && reviewable.length > 0 && (
          <span className="btn btn-outline" onClick={() => setShowReviewForm(!showReviewForm)}>Leave a Review</span>
        )}
      </div>

      {user?.role === 'consumer' && reviewable.length === 0 && (
        <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: -14, marginBottom: 20 }}>
          You can leave a review once you've completed a request with this business.
        </p>
      )}

      {showReviewForm && (
        <form onSubmit={submitReview} className="card" style={{ maxWidth: 400 }}>
          <div className="field">
            <label>Which completed request is this for?</label>
            <select value={selectedRequestId} onChange={(e) => setSelectedRequestId(e.target.value)}>
              {reviewable.map((r) => (
                <option key={r.id} value={r.id}>{r.description.slice(0, 40)}{r.description.length > 40 ? '...' : ''}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Rating</label>
            <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
            </select>
          </div>
          <div className="field">
            <label>Comment</label>
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} />
          </div>
          {reviewError && <p style={{ color: '#C1432E', fontSize: 13 }}>{reviewError}</p>}
          <button type="submit" className="btn btn-primary">Submit Review</button>
        </form>
      )}

      <div style={{ height: 2, background: 'var(--ink)', opacity: 0.12, margin: '20px 0' }} />

      <h3 className="brand" style={{ fontSize: 16, marginBottom: 12 }}>Reviews</h3>
      {reviews.length === 0 ? (
        <p className="empty-state">No reviews yet — be the first.</p>
      ) : (
        reviews.map((r, i) => (
          <div key={r.id} className="card fade-in" style={{ animationDelay: `${Math.min(i, 6) * 0.06}s` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 13 }}>{r.reviewer_email.split('@')[0]}</strong>
              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: 'var(--muted)' }}>
                {new Date(r.created_at).toLocaleDateString()}
              </span>
            </div>
            <p className="stars" style={{ fontSize: 12 }}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>
            <p style={{ fontSize: 13, margin: 0 }}>{r.comment}</p>
          </div>
        ))
      )}
    </div>
  );
}

function AnimatedStars({ rating, count }) {
  const fillPercent = Math.max(0, Math.min(100, (rating / 5) * 100));
  return (
    <p style={{ margin: '4px 0 16px', fontWeight: 700 }}>
      <span className="star-fill-track">
        ★★★★★
        <span className="star-fill-overlay" style={{ '--fill': `${fillPercent}%` }}>★★★★★</span>
      </span>
      <span style={{ marginLeft: 8, color: 'var(--muted)', fontWeight: 500, fontSize: 13 }}>
        {rating.toFixed(1)} ({count} reviews)
      </span>
    </p>
  );
}
