import React, { useState } from 'react';
import { API_BASE_URL } from '../apiBase';

const PatientRegistration = ({ token, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    bed_number: '',
    patient_name: '',
    risk_level: 'Medium',
    custom_turn_interval_minutes: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    // Validation
    if (!formData.bed_number.trim()) {
      setError('Bed number is required');
      setLoading(false);
      return;
    }

    if (!formData.patient_name.trim()) {
      setError('Patient name is required');
      setLoading(false);
      return;
    }

    if (formData.custom_turn_interval_minutes !== '') {
      const parsedMinutes = Number(formData.custom_turn_interval_minutes);
      if (!Number.isInteger(parsedMinutes) || parsedMinutes <= 0) {
        setError('Custom minutes must be a whole number greater than 0');
        setLoading(false);
        return;
      }
    }

    try {
      const response = await fetch(`${API_BASE_URL}/patients.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || data.message || 'Failed to register patient');
        return;
      }

      setSuccess('Patient registered successfully!');
      setFormData({
        bed_number: '',
        patient_name: '',
        risk_level: 'Medium',
        custom_turn_interval_minutes: '',
      });

      // Close modal after success
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Registration error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center p-3 sm:p-4 z-50">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 sm:p-8 max-w-md w-full max-h-[92vh] overflow-y-auto safe-turn-card">
        <h2 className="text-2xl font-bold text-white mb-4">Register New Patient</h2>

        {error && (
          <div className="mb-4 p-4 bg-red-900/30 border border-red-700 rounded-lg">
            <p className="text-red-200 text-sm">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-4 p-4 bg-green-900/30 border border-green-700 rounded-lg">
            <p className="text-green-200 text-sm">{success}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          {/* Bed Number */}
          <div>
            <label htmlFor="bed_number" className="block text-sm font-medium text-slate-300 mb-2">
              Bed Number
            </label>
            <input
              type="text"
              id="bed_number"
              name="bed_number"
              value={formData.bed_number}
              onChange={handleChange}
              required
                className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="e.g., 101, 102"
            />
          </div>

          {/* Patient Name */}
          <div>
            <label htmlFor="patient_name" className="block text-sm font-medium text-slate-300 mb-2">
              Patient Name
            </label>
            <input
              type="text"
              id="patient_name"
              name="patient_name"
              value={formData.patient_name}
              onChange={handleChange}
              required
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="Full name"
            />
          </div>

          {/* Risk Level */}
          <div>
            <label htmlFor="risk_level" className="block text-sm font-medium text-slate-300 mb-2">
              Risk Level
            </label>
            <select
              id="risk_level"
              name="risk_level"
              value={formData.risk_level}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="High">High (Turn every 120 minutes)</option>
              <option value="Medium">Medium (Turn every 180 minutes)</option>
              <option value="Low">Low (Turn every 240 minutes)</option>
            </select>
          </div>

          <div>
            <label htmlFor="custom_turn_interval_minutes" className="block text-sm font-medium text-slate-300 mb-2">
              Custom Turn Minutes (Optional)
            </label>
            <input
              type="number"
              id="custom_turn_interval_minutes"
              name="custom_turn_interval_minutes"
              min="1"
              step="1"
              value={formData.custom_turn_interval_minutes}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="Example: 90"
            />
            <p className="mt-1 text-xs text-slate-400">If empty, system uses risk-level default interval.</p>
          </div>

          {/* Buttons */}
          <div className="flex flex-col-reverse sm:flex-row gap-2 justify-end pt-4">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-green-800 text-white rounded-lg transition safe-turn-glow-green"
            >
              {loading ? 'Registering...' : 'Register Patient'}
            </button>
          </div>
        </form>

        <div className="mt-6 p-4 bg-slate-700/50 rounded-lg border border-slate-600">
          <p className="text-slate-300 text-xs">
            <span className="font-semibold text-blue-400">ℹ️ Note:</span>
            <br />
            After registration, the patient will appear on your dashboard with a 15-minute countdown to their first turn.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PatientRegistration;
