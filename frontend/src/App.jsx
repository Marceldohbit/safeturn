import React, { useEffect, useState } from 'react';
import Auth from './components/Auth';
import AdminDashboard from './components/AdminDashboard';
import PatientDashboard from './components/PatientDashboard';
import PatientRegistration from './components/PatientRegistration';

export default function App() {
  const [authToken, setAuthToken] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showRegisterPatient, setShowRegisterPatient] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');

    if (token && user) {
      try {
        setAuthToken(token);
        setCurrentUser(JSON.parse(user));
      } catch (error) {
        console.error('Failed to parse stored user', error);
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
      }
    }

    setLoading(false);
  }, []);

  const handleLoginSuccess = (user, token) => {
    setCurrentUser(user);
    setAuthToken(token);
    localStorage.setItem('authToken', token);
    localStorage.setItem('user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    setShowRegisterPatient(false);
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
  };

  if (loading) {
    return (
      <div className="min-h-screen safe-turn-shell bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
        <p className="text-slate-300 text-base sm:text-lg text-center">Loading...</p>
      </div>
    );
  }

  if (!authToken || !currentUser) {
    return <Auth onLoginSuccess={handleLoginSuccess} />;
  }

  if (currentUser.role === 'admin') {
    return <AdminDashboard user={currentUser} token={authToken} onLogout={handleLogout} />;
  }

  return (
    <>
      <PatientDashboard
        user={currentUser}
        token={authToken}
        onLogout={handleLogout}
        onShowRegisterPatient={() => setShowRegisterPatient(true)}
      />

      {showRegisterPatient ? (
        <PatientRegistration
          token={authToken}
          onClose={() => setShowRegisterPatient(false)}
          onSuccess={() => setShowRegisterPatient(false)}
        />
      ) : null}
    </>
  );
}
