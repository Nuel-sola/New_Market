import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';

import Login from './pages/Login';
import VerifyEmail from './pages/VerifyEmail';
import Browse from './pages/Browse';
import BusinessProfile from './pages/BusinessProfile';
import PostRequest from './pages/PostRequest';
import MyRequests from './pages/MyRequests';
import BusinessDashboard from './pages/BusinessDashboard';
import OpenRequests from './pages/OpenRequests';
import OccasionBundle from './pages/OccasionBundle';
import Contact from './pages/Contact';
import AdminDashboard from './pages/AdminDashboard';

import './styles/theme.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/verify/:token" element={<VerifyEmail />} />
          <Route path="/" element={<Browse />} />
          <Route path="/business/:id" element={<BusinessProfile />} />
          <Route path="/occasions" element={<OccasionBundle />} />
          <Route path="/contact" element={<Contact />} />

          <Route path="/post" element={<ProtectedRoute roles={['consumer']}><PostRequest /></ProtectedRoute>} />
          <Route path="/my-requests" element={<ProtectedRoute roles={['consumer']}><MyRequests /></ProtectedRoute>} />

          <Route path="/dashboard" element={<ProtectedRoute roles={['business']}><BusinessDashboard /></ProtectedRoute>} />
          <Route path="/open-requests" element={<ProtectedRoute roles={['business']}><OpenRequests /></ProtectedRoute>} />

          <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
