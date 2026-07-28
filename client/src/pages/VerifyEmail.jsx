import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';

export default function VerifyEmail() {
  const { token } = useParams();
  const [status, setStatus] = useState('checking'); // checking | success | error
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.get(`/auth/verify/${token}`)
      .then(() => setStatus('success'))
      .catch((err) => {
        setStatus('error');
        setMessage(err.message);
      });
  }, [token]);

  return (
    <div className="wrap" style={{ maxWidth: 420, textAlign: 'center' }}>
      {status === 'checking' && <p>Verifying...</p>}
      {status === 'success' && (
        <>
          <h1 className="brand" style={{ fontSize: 22 }}>Email Verified ✓</h1>
          <p style={{ color: 'var(--muted)', marginBottom: 20 }}>Your account is active. You can log in now.</p>
          <Link to="/login" className="btn btn-primary">Go to Login</Link>
        </>
      )}
      {status === 'error' && (
        <>
          <h1 className="brand" style={{ fontSize: 22 }}>Verification Failed</h1>
          <p style={{ color: '#C1432E' }}>{message}</p>
        </>
      )}
    </div>
  );
}
