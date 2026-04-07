import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../apiBase';

const AdminDashboard = ({ user, token, onLogout }) => {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [actioningUserId, setActioningUserId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingUserId, setRejectingUserId] = useState(null);

  useEffect(() => {
    fetchPendingUsers();
    const interval = setInterval(fetchPendingUsers, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchPendingUsers = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/pending-approvals.php`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to fetch pending approvals');
        return;
      }

      setPendingUsers(data.pending_users || []);
    } catch (err) {
      setError('Network error. Could not fetch pending users.');
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (userId) => {
    setActioningUserId(userId);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/auth/approve-agent.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          user_id: userId,
          action: 'approve',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to approve user');
        return;
      }

      setSuccess('Agent approved successfully!');
      fetchPendingUsers();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Network error during approval.');
      console.error('Approve error:', err);
    } finally {
      setActioningUserId(null);
    }
  };

  const handleRejectClick = (userId) => {
    setRejectingUserId(userId);
    setShowRejectModal(true);
  };

  const handleRejectSubmit = async () => {
    if (!rejectionReason.trim()) {
      setError('Please provide a rejection reason');
      return;
    }

    setActioningUserId(rejectingUserId);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/auth/approve-agent.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          user_id: rejectingUserId,
          action: 'reject',
          reason: rejectionReason,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to reject user');
        return;
      }

      setSuccess('Agent rejected successfully!');
      setShowRejectModal(false);
      setRejectionReason('');
      fetchPendingUsers();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Network error during rejection.');
      console.error('Reject error:', err);
    } finally {
      setActioningUserId(null);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen safe-turn-shell bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-200 text-xl">Access Denied. Admin only.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen safe-turn-shell bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:py-4 flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
          <div className="flex items-center gap-3">
            <img src="/images/logo.png" alt="SafeTurn logo" className="h-10 w-auto object-contain" />
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-white">SafeTurn Admin</h1>
              <p className="text-slate-400 text-xs sm:text-sm">Pending Agent Approvals</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
            <div className="text-left sm:text-right">
              <p className="text-white text-sm font-medium">{user.full_name}</p>
              <p className="text-slate-400 text-xs">{user.email}</p>
            </div>
            <button
              onClick={onLogout}
              className="w-full sm:w-auto px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-3 py-4 sm:p-4">
        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-900/30 border border-red-700 rounded-lg">
            <p className="text-red-200">{error}</p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-4 p-4 bg-green-900/30 border border-green-700 rounded-lg">
            <p className="text-green-200">{success}</p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <p className="text-slate-400">Loading pending approvals...</p>
          </div>
        )}

        {/* Pending Users Table */}
        {!loading && (
          <div className="safe-turn-card">
            {pendingUsers.length === 0 ? (
              <div className="bg-slate-800 rounded-lg border border-slate-700 p-12 text-center">
                <p className="text-slate-400 text-lg">No pending approvals</p>
                <p className="text-slate-500 text-sm">All agents have been reviewed</p>
              </div>
            ) : (
              <>
                <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden hidden md:block">
                  <table className="w-full">
                  <thead className="bg-slate-700 border-b border-slate-600">
                    <tr>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">
                        Role
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">
                        Applied
                      </th>
                      <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {pendingUsers.map((pendingUser) => (
                      <tr key={pendingUser.id} className="hover:bg-slate-700/50 transition">
                        <td className="px-6 py-4 text-sm text-white">{pendingUser.full_name}</td>
                        <td className="px-6 py-4 text-sm text-slate-300">{pendingUser.email}</td>
                        <td className="px-6 py-4 text-sm">
                          <span className="px-3 py-1 bg-blue-900/30 border border-blue-700 text-blue-200 rounded-full text-xs font-medium">
                            {pendingUser.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-400">
                          {new Date(pendingUser.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex gap-2 justify-end">
                            <button
                              onClick={() => handleApprove(pendingUser.id)}
                              disabled={actioningUserId === pendingUser.id}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-800 text-white text-sm font-medium rounded-lg transition safe-turn-glow-green"
                            >
                              {actioningUserId === pendingUser.id ? '...' : 'Approve'}
                            </button>
                            <button
                              onClick={() => handleRejectClick(pendingUser.id)}
                              disabled={actioningUserId === pendingUser.id}
                              className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white text-sm font-medium rounded-lg transition"
                            >
                              {actioningUserId === pendingUser.id ? '...' : 'Reject'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>

                <div className="md:hidden space-y-3">
                  {pendingUsers.map((pendingUser) => (
                    <div key={pendingUser.id} className="bg-slate-800 rounded-2xl border border-slate-700 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-white font-semibold">{pendingUser.full_name}</p>
                          <p className="text-slate-300 text-sm break-all">{pendingUser.email}</p>
                        </div>
                        <span className="px-3 py-1 bg-blue-900/30 border border-blue-700 text-blue-200 rounded-full text-[11px] font-medium">
                          {pendingUser.role}
                        </span>
                      </div>
                      <p className="mt-2 text-slate-400 text-xs">Applied: {new Date(pendingUser.created_at).toLocaleDateString()}</p>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleApprove(pendingUser.id)}
                          disabled={actioningUserId === pendingUser.id}
                          className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-green-800 text-white text-sm font-medium rounded-lg transition safe-turn-glow-green"
                        >
                          {actioningUserId === pendingUser.id ? '...' : 'Approve'}
                        </button>
                        <button
                          onClick={() => handleRejectClick(pendingUser.id)}
                          disabled={actioningUserId === pendingUser.id}
                          className="w-full px-4 py-3 bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white text-sm font-medium rounded-lg transition"
                        >
                          {actioningUserId === pendingUser.id ? '...' : 'Reject'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-white mb-4">Reject Agent</h2>
            <p className="text-slate-300 mb-4">
              Please provide a reason for rejecting this agent:
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter reason for rejection..."
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 mb-4"
              rows="4"
            />
            <div className="flex flex-col-reverse sm:flex-row gap-2 justify-end">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectionReason('');
                  setRejectingUserId(null);
                }}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectSubmit}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
