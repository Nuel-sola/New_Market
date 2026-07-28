import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [role, setRole] = useState('consumer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const [needsVerification, setNeedsVerification] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'signup') {
        await signup(email, password, role);
        setNeedsVerification(true);
        return;
      }
      const user = await login(email, password);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'business') navigate('/dashboard');
      else navigate('/');
    } catch (err) {
      setError(err.message);
    }
  };

  if (needsVerification) {
    return (
      <div className="wrap" style={{ maxWidth: 420, textAlign: 'center' }}>
        <h1 className="brand" style={{ fontSize: 22 }}>Check your email</h1>
        <p style={{ color: 'var(--muted)', fontSize: 14 }}>
          We sent a verification link to <strong>{email}</strong>. Click it to activate your account, then come back and log in.
        </p>
        <p style={{ fontSize: 11, color: 'var(--muted)', marginTop: 16 }}>
          (No real email service is wired up yet — check your server's terminal for the verification link during development.)
        </p>
      </div>
    );
  }


  return (
    <div className="wrap" style={{ maxWidth: 420 }}>
      <h1 className="brand" style={{ textAlign: 'center', fontSize: 24 }}>Local&nbsp;Market</h1>
      <p style={{ textAlign: 'center', color: 'var(--muted)', fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, marginBottom: 24 }}>
        FIND &amp; BE FOUND, LOCALLY
      </p>

      {mode === 'signup' && (
        <div className="chip-row" style={{ justifyContent: 'center' }}>
          <span className={`chip ${role === 'consumer' ? 'on' : ''}`} onClick={() => setRole('consumer')}>I need a service</span>
          <span className={`chip ${role === 'business' ? 'on' : ''}`} onClick={() => setRole('business')}>I'm a business</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p style={{ color: '#C1432E', fontSize: 13 }}>{error}</p>}
        <button type="submit" className="btn btn-primary btn-block">
          {mode === 'login' ? 'Log In' : 'Create Account'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 16, fontSize: 13 }}>
        {mode === 'login' ? (
          <>New here? <span style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }} onClick={() => setMode('signup')}>Create an account</span></>
        ) : (
          <>Already have an account? <span style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }} onClick={() => setMode('login')}>Log in</span></>
        )}
      </p>
    </div>
  );
}
