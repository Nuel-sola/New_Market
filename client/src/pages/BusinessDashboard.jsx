import { useState, useEffect } from 'react';
import { api } from '../api/client';

export default function BusinessDashboard() {
  const [business, setBusiness] = useState(null);
  const [categories, setCategories] = useState([]);
  const [regions, setRegions] = useState([]);
  const [form, setForm] = useState({ category_id: '', region_id: '', name: '', description: '', area: '', phone: '', whatsapp: '' });
  const [loading, setLoading] = useState(true);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);

  const load = async () => {
    const [biz, cats, regs] = await Promise.all([api.get('/businesses/mine'), api.get('/categories'), api.get('/regions')]);
    setCategories(cats);
    setRegions(regs);
    if (biz) {
      const full = await api.get(`/businesses/${biz.id}`); // includes media
      setBusiness(full);
      setForm({ ...full });
    } else {
      setBusiness(null);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const flash = (msg) => {
    setSaveMessage(msg);
    setTimeout(() => setSaveMessage(''), 4000);
  };

  const validateWhatsapp = (value) => {
    if (!value) return true; // optional field
    return /^[0-9]{7,15}$/.test(value.replace(/[^0-9]/g, ''));
  };

  const goToStep2 = (e) => {
    e.preventDefault();
    setError('');
    if (!form.category_id || !form.name) {
      setError('Category and business name are required');
      return;
    }
    setStep(2);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    if (form.whatsapp && !validateWhatsapp(form.whatsapp)) {
      setError('WhatsApp number should be digits only, e.g. 14165551234');
      return;
    }
    try {
      await api.post('/businesses', form);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');
    if (form.whatsapp && !validateWhatsapp(form.whatsapp)) {
      setError('WhatsApp number should be digits only, e.g. 14165551234');
      return;
    }
    try {
      await api.patch(`/businesses/${business.id}`, form);
      await load();
      flash('✓ Saved — your profile is updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFileSelect = (f) => {
    setFile(f);
    setPreviewUrl(f ? URL.createObjectURL(f) : null);
  };

  const handleUpload = async () => {
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    await api.postForm(`/businesses/${business.id}/media`, formData);
    setFile(null);
    setPreviewUrl(null);
    await load();
    flash('✓ Photo/video uploaded.');
  };

  const deleteMedia = async (mediaId) => {
    if (!window.confirm('Remove this photo/video?')) return;
    await api.del(`/businesses/${business.id}/media/${mediaId}`);
    await load();
  };

  const moveMedia = async (media, direction) => {
    const list = business.media;
    const idx = list.findIndex((m) => m.id === media.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    const other = list[swapIdx];
    // Assign explicit index-based sort_order values -- avoids relying on
    // existing values that may all be 0/null (uploads default to 0).
    await Promise.all([
      api.patch(`/businesses/${business.id}/media/${media.id}`, { sort_order: swapIdx }),
      api.patch(`/businesses/${business.id}/media/${other.id}`, { sort_order: idx }),
    ]);
    load();
  };

  if (loading) return <p className="empty-state">Loading...</p>;

  if (!business) {
    return (
      <div className="wrap" style={{ maxWidth: 480 }}>
        <h1 className="brand" style={{ fontSize: 22 }}>Set Up Your Business</h1>
        <p style={{ color: 'var(--muted)', marginBottom: 10 }}>This goes to Local Market's team for a quick review before it's visible to customers.</p>

        <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
          <div style={{ flex: 1, height: 4, borderRadius: 2, background: 'var(--primary)' }} />
          <div style={{ flex: 1, height: 4, borderRadius: 2, background: step >= 2 ? 'var(--primary)' : 'var(--line)' }} />
        </div>

        <form onSubmit={step === 1 ? goToStep2 : handleCreate}>
          {step === 1 && (
            <>
              <p style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: 'var(--muted)', marginBottom: 12 }}>STEP 1 OF 2 — THE BASICS</p>
              <div className="field">
                <label>Category</label>
                <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} required>
                  <option value="">Select category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Region / Style</label>
                <select value={form.region_id} onChange={(e) => setForm({ ...form, region_id: e.target.value })}>
                  <option value="">Select region</option>
                  {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Business Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              {error && <p style={{ color: '#C1432E', fontSize: 13 }}>{error}</p>}
              <button type="submit" className="btn btn-primary btn-block">Continue</button>
            </>
          )}

          {step === 2 && (
            <>
              <p style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: 'var(--muted)', marginBottom: 12 }}>STEP 2 OF 2 — DETAILS &amp; CONTACT</p>
              <div className="field">
                <label>Description</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="field">
                <label>Area Served</label>
                <input placeholder="e.g. North York" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <div className="field" style={{ flex: 1 }}>
                  <label>Phone</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="field" style={{ flex: 1 }}>
                  <label>WhatsApp Number</label>
                  <input placeholder="e.g. 14165551234" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
                </div>
              </div>
              {error && <p style={{ color: '#C1432E', fontSize: 13 }}>{error}</p>}
              <div style={{ display: 'flex', gap: 10 }}>
                <span className="btn btn-outline" onClick={() => setStep(1)}>Back</span>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Create Profile</button>
              </div>
            </>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="wrap" style={{ maxWidth: 560 }}>
      <h1 className="brand" style={{ fontSize: 22 }}>My Business</h1>
      <span className="tag" style={{ marginBottom: 16 }}>
        Status: {business.status.toUpperCase()}
        {business.status === 'pending' && ' — waiting on approval'}
      </span>

      <form onSubmit={handleUpdate} style={{ marginTop: 16 }}>
        <div className="field">
          <label>Category</label>
          <select value={form.category_id || ''} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Business Name</label>
          <input value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea rows={3} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="field">
          <label>Area Served</label>
          <input value={form.area || ''} onChange={(e) => setForm({ ...form, area: e.target.value })} />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div className="field" style={{ flex: 1 }}>
            <label>Phone</label>
            <input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <label>WhatsApp</label>
            <input value={form.whatsapp || ''} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
          </div>
        </div>
        {error && <p style={{ color: '#C1432E', fontSize: 13 }}>{error}</p>}
        <button type="submit" className="btn btn-primary">Save Changes</button>
        {saveMessage && <span style={{ marginLeft: 12, color: '#1B4B43', fontWeight: 600, fontSize: 13 }}>{saveMessage}</span>}
      </form>

      <div style={{ height: 2, background: 'var(--ink)', opacity: 0.12, margin: '24px 0' }} />

      <h3 className="brand" style={{ fontSize: 15, marginBottom: 10 }}>Photos &amp; Video</h3>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {business.media?.map((m, idx) => (
          <div key={m.id} style={{ width: 100, border: '2px solid var(--ink)', borderRadius: 8, overflow: 'hidden' }}>
            <div style={{ width: '100%', height: 90 }}>
              {m.type === 'video' ? (
                <video src={`http://localhost:5000${m.url}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <img src={`http://localhost:5000${m.url}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 5px', background: 'var(--card)' }}>
              <span style={{ cursor: idx === 0 ? 'default' : 'pointer', opacity: idx === 0 ? 0.3 : 1, fontSize: 12 }} onClick={() => idx > 0 && moveMedia(m, 'up')}>◀</span>
              <span style={{ cursor: 'pointer', fontSize: 11, color: '#C1432E' }} onClick={() => deleteMedia(m.id)}>✕</span>
              <span style={{ cursor: idx === business.media.length - 1 ? 'default' : 'pointer', opacity: idx === business.media.length - 1 ? 0.3 : 1, fontSize: 12 }} onClick={() => idx < business.media.length - 1 && moveMedia(m, 'down')}>▶</span>
            </div>
          </div>
        ))}
      </div>

      <input type="file" accept="image/*,video/*" onChange={(e) => handleFileSelect(e.target.files[0])} />
      {previewUrl && (
        <div style={{ marginTop: 10 }}>
          <p style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 6 }}>Preview:</p>
          {file?.type.startsWith('video') ? (
            <video src={previewUrl} style={{ width: 140, height: 100, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--ink)' }} controls />
          ) : (
            <img src={previewUrl} style={{ width: 140, height: 100, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--ink)' }} />
          )}
        </div>
      )}
      <div style={{ marginTop: 10 }}>
        <span className="btn btn-outline" onClick={handleUpload}>Upload</span>
        {saveMessage && <span style={{ marginLeft: 12, color: '#1B4B43', fontWeight: 600, fontSize: 13 }}>{saveMessage}</span>}
      </div>
    </div>
  );
}
