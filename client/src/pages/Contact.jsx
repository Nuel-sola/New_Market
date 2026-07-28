import { useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Contact() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: '', email: user?.email || '', message: '' });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      // Public endpoint -- no login required, since a visitor with a
      // problem shouldn't need an account first to reach support.
      await api.post('/support', { name: form.name, email: form.email, message: form.message });
      setSent(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="wrap" style={{ maxWidth: 480 }}>
      <h1 className="brand" style={{ fontSize: 22 }}>Contact Us</h1>
      <p style={{ color: 'var(--muted)', marginBottom: 20 }}>
        Having trouble with the app, a business, or your account? Reach out and we'll get back to you.
      </p>

      <div className="card" style={{ marginBottom: 20 }}>
        <p style={{ margin: '0 0 6px', fontSize: 13 }}>📧 <strong>Email:</strong> support@localmarket.ca</p>
        <p style={{ margin: 0, fontSize: 13 }}>💬 <strong>WhatsApp:</strong> +1 (416) 000-0000</p>
      </div>

      {sent ? (
        <p style={{ color: '#1B4B43', fontWeight: 600 }}>✓ Thanks — your message was sent. We'll follow up by email.</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Your Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="field">
            <label>Your Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="field">
            <label>Message</label>
            <textarea rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required />
          </div>
          {error && <p style={{ color: '#C1432E', fontSize: 13 }}>{error}</p>}
          <button type="submit" className="btn btn-primary btn-block">Send Message</button>
        </form>
      )}
    </div>
  );
}
