import React, { useEffect, useMemo, useRef, useState } from 'react';

const DEFAULT_API_BASE_URL =
  typeof window !== 'undefined' && (window.location.port === '5173' || window.location.port === '4173')
    ? '/backend/api'
    : '/backend/api';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL).replace(/\/$/, '');
const POLL_INTERVAL_MS = 30_000;
const GREEN_THRESHOLD_MINUTES = 15;
const OVERDUE_BEEP_COUNT = 3;
const OVERDUE_BEEP_GAP_MS = 600;

const STATUS_STYLES = {
  green: {
    label: 'Recently turned',
    accent: 'border-[#22c55e]/70 bg-[#22c55e]/12 text-[#dcfce7]',
    chip: 'bg-[#22c55e] text-slate-950',
    ring: 'ring-[#22c55e]/35',
    bar: 'bg-[#22c55e]',
  },
  yellow: {
    label: 'Due soon',
    accent: 'border-[#f59e0b]/70 bg-[#f59e0b]/12 text-[#ffedd5]',
    chip: 'bg-[#f59e0b] text-slate-950',
    ring: 'ring-[#f59e0b]/35',
    bar: 'bg-[#f59e0b]',
  },
  red: {
    label: 'Overdue',
    accent: 'border-[#ef4444]/80 bg-[#ef4444]/12 text-[#fee2e2]',
    chip: 'bg-[#ef4444] text-white',
    ring: 'ring-[#ef4444]/45',
    bar: 'bg-[#ef4444]',
  },
};

const RISK_INTERVAL_MINUTES = {
  High: 120,
  Medium: 180,
  Low: 240,
};

function formatClock(timestamp) {
  if (!timestamp) return '--';

  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    month: 'short',
    day: '2-digit',
  }).format(new Date(timestamp));
}

function formatDurationFromSeconds(totalSeconds) {
  if (totalSeconds === null || Number.isNaN(totalSeconds)) return '--:--';

  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function getPatientState(patient, nowMs) {
  const nextTurnDueMs = patient.next_turn_due ? new Date(patient.next_turn_due).getTime() : null;

  if (nextTurnDueMs === null || Number.isNaN(nextTurnDueMs)) {
    return {
      ...patient,
      status: 'green',
      statusLabel: STATUS_STYLES.green.label,
      timeRemainingSeconds: null,
      timeRemainingLabel: '--:--',
      minutesRemaining: null,
      isOverdue: false,
      overdueBySeconds: 0,
    };
  }

  const secondsRemaining = Math.round((nextTurnDueMs - nowMs) / 1000);
  const minutesRemaining = Math.ceil(secondsRemaining / 60);
  const isOverdue = secondsRemaining <= 0;
  const status = isOverdue ? 'red' : secondsRemaining <= GREEN_THRESHOLD_MINUTES * 60 ? 'yellow' : 'green';

  return {
    ...patient,
    status,
    statusLabel: STATUS_STYLES[status].label,
    timeRemainingSeconds: secondsRemaining,
    timeRemainingLabel: isOverdue ? `Overdue by ${formatDurationFromSeconds(Math.abs(secondsRemaining))}` : formatDurationFromSeconds(secondsRemaining),
    minutesRemaining: isOverdue ? 0 : minutesRemaining,
    isOverdue,
    overdueBySeconds: isOverdue ? Math.abs(secondsRemaining) : 0,
  };
}

function getRiskIntervalMinutes(patient) {
  if (patient?.turn_interval_minutes && Number(patient.turn_interval_minutes) > 0) {
    return Number(patient.turn_interval_minutes);
  }

  return RISK_INTERVAL_MINUTES[patient?.risk_level] ?? 180;
}

const PatientDashboard = ({ user, token, onLogout, onShowRegisterPatient }) => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [clock, setClock] = useState(Date.now());
  const [savingId, setSavingId] = useState(null);
  const [notice, setNotice] = useState(null);
  const previousStatusRef = useRef(new Map());
  const overdueAnnouncedRef = useRef(new Set());
  const audioContextRef = useRef(null);

  const playBeep = () => {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        return;
      }

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }

      const context = audioContextRef.current;
      if (context.state === 'suspended') {
        context.resume().catch(() => {});
      }

      const oscillator = context.createOscillator();
      const gainNode = context.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.value = 880;
      gainNode.gain.value = 0.07;

      oscillator.connect(gainNode);
      gainNode.connect(context.destination);

      oscillator.start();
      oscillator.stop(context.currentTime + 0.18);
    } catch (error) {
      // Browser audio policies can block autoplay, silently ignore.
    }
  };

  const startOverdueAlert = async (patient) => {
    if (overdueAnnouncedRef.current.has(patient.id)) {
      return;
    }

    overdueAnnouncedRef.current.add(patient.id);

    const initialMessage = `Patient in Bed ${patient.bed_number} is overdue.`;
    setNotice({ type: 'danger', message: initialMessage });

    for (let index = 0; index < OVERDUE_BEEP_COUNT; index += 1) {
      playBeep();
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => window.setTimeout(resolve, OVERDUE_BEEP_GAP_MS));
    }

    const latestStatus = previousStatusRef.current.get(patient.id);
    if (latestStatus === 'red') {
      const voiceMessage = `Attention, Patient in Bed ${patient.bed_number} is overdue for a turn`;

      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(voiceMessage);
        utterance.rate = 1;
        utterance.pitch = 1;
        utterance.volume = 1;
        window.speechSynthesis.speak(utterance);
      }

      setNotice({ type: 'danger', message: voiceMessage });
    }
  };

  useEffect(() => {
    const interval = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const clearNotice = notice
      ? window.setTimeout(() => setNotice(null), 3500)
      : null;

    return () => {
      if (clearNotice) {
        window.clearTimeout(clearNotice);
      }
    };
  }, [notice]);

  useEffect(() => {
    return () => {
      overdueAnnouncedRef.current.clear();

      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadPatients() {
      try {
        if (!cancelled) {
          setError('');
        }

        const response = await fetch(`${API_BASE_URL}/patients.php`, {
          headers: { Accept: 'application/json' },
        });
        const payload = await response.json();

        if (!response.ok || !payload.ok) {
          throw new Error(payload.message || 'Unable to load the ward dashboard.');
        }

        if (cancelled) return;

        setPatients(payload.data ?? []);
        setLastUpdated(payload.generated_at ?? new Date().toISOString());
        setLoading(false);
      } catch (fetchError) {
        if (cancelled) return;

        setLoading(false);
        setError(fetchError instanceof Error ? fetchError.message : 'Unable to load the ward dashboard.');
      }
    }

    loadPatients();
    const poller = window.setInterval(loadPatients, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(poller);
    };
  }, []);

  const livePatients = useMemo(() => {
    return patients.map((patient) => getPatientState(patient, clock)).sort((left, right) => {
      const leftOverduePriority = left.isOverdue ? 0 : 1;
      const rightOverduePriority = right.isOverdue ? 0 : 1;

      if (leftOverduePriority !== rightOverduePriority) {
        return leftOverduePriority - rightOverduePriority;
      }

      const leftDueMs = left.next_turn_due ? new Date(left.next_turn_due).getTime() : Number.POSITIVE_INFINITY;
      const rightDueMs = right.next_turn_due ? new Date(right.next_turn_due).getTime() : Number.POSITIVE_INFINITY;

      if (leftDueMs !== rightDueMs) {
        return leftDueMs - rightDueMs;
      }

      const leftBed = Number.parseInt(left.bed_number, 10);
      const rightBed = Number.parseInt(right.bed_number, 10);

      if (Number.isNaN(leftBed) || Number.isNaN(rightBed)) {
        return String(left.bed_number).localeCompare(String(right.bed_number), undefined, { numeric: true });
      }

      return leftBed - rightBed;
    });
  }, [patients, clock]);

  const statusSummary = useMemo(() => {
    return livePatients.reduce(
      (summary, patient) => {
        summary[patient.status] += 1;
        return summary;
      },
      { green: 0, yellow: 0, red: 0 }
    );
  }, [livePatients]);

  useEffect(() => {
    livePatients.forEach((patient) => {
      const previousStatus = previousStatusRef.current.get(patient.id);

      if (patient.status === 'red' && previousStatus !== 'red') {
        void startOverdueAlert(patient);
      }

      previousStatusRef.current.set(patient.id, patient.status);

      if (patient.status !== 'red') {
        overdueAnnouncedRef.current.delete(patient.id);
      }
    });
  }, [livePatients]);

  async function refreshPatients() {
    try {
      const response = await fetch(`${API_BASE_URL}/patients.php`, {
        headers: { Accept: 'application/json' },
      });
      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        throw new Error(payload.message || 'Unable to refresh the ward dashboard.');
      }

      setPatients(payload.data ?? []);
      setLastUpdated(payload.generated_at ?? new Date().toISOString());
      setError('');
    } catch (refreshError) {
      setError(refreshError instanceof Error ? refreshError.message : 'Unable to refresh the ward dashboard.');
    }
  }

  async function confirmTurn(patientId) {
    setSavingId(patientId);

    try {
      const response = await fetch(`${API_BASE_URL}/confirm_turn.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ id: patientId }),
      });

      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        throw new Error(payload.message || 'Unable to confirm the turn.');
      }

      const confirmedPatient = payload.patient;
      const nextMinutes = getRiskIntervalMinutes(confirmedPatient);

      setPatients((current) => current.map((patient) => (patient.id === patientId ? confirmedPatient : patient)));
      setLastUpdated(new Date().toISOString());
      setNotice({ type: 'success', message: `Turn confirmed for Bed ${confirmedPatient.bed_number}. Next turn scheduled in ${nextMinutes} minutes.` });

      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const confirmationSpeech = new SpeechSynthesisUtterance(
          `Turn confirmed for bed ${confirmedPatient.bed_number}. Next turn in ${nextMinutes} minutes.`
        );
        confirmationSpeech.rate = 1;
        confirmationSpeech.pitch = 1;
        confirmationSpeech.volume = 1;
        window.speechSynthesis.speak(confirmationSpeech);
      }

      setError('');
    } catch (confirmError) {
      setNotice({ type: 'danger', message: confirmError instanceof Error ? confirmError.message : 'Unable to confirm the turn.' });
    } finally {
      setSavingId(null);
    }
  }

  const cards = livePatients.map((patient, index) => {
    const styles = STATUS_STYLES[patient.status];
    const isSaving = savingId === patient.id;

    return (
      <article
        key={patient.id}
        className={`safe-turn-card relative overflow-hidden rounded-[20px] sm:rounded-[28px] border p-4 sm:p-5 shadow-[0_18px_70px_rgba(2,6,23,0.55)] backdrop-blur ${styles.accent} ${styles.ring} ${patient.status === 'green' ? 'safe-turn-glow-green' : ''} ${patient.status === 'red' ? 'ring-2' : ''}`}
        style={{ animationDelay: `${Math.min(index, 12) * 50}ms` }}
      >
        <div className={`absolute inset-x-0 top-0 h-1 ${styles.bar}`} />

        <div className="flex items-start justify-between gap-2 sm:gap-3">
          <div>
            <div className="text-[10px] sm:text-xs uppercase tracking-[0.24em] sm:tracking-[0.3em] text-slate-400">Bed {patient.bed_number}</div>
            <h2 className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-semibold text-slate-50 leading-tight">{patient.patient_name}</h2>
          </div>

          <div className={`rounded-full px-2.5 sm:px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.16em] sm:tracking-[0.2em] ${styles.chip}`}>
            {patient.statusLabel}
          </div>
        </div>

        <div className="mt-4 sm:mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/8 bg-slate-950/50 p-3 sm:p-4">
            <div className="text-[10px] sm:text-xs uppercase tracking-[0.18em] sm:tracking-[0.24em] text-slate-400">Time Remaining</div>
            <div className="mt-2 text-2xl sm:text-4xl font-semibold tracking-[0.12em] sm:tracking-[0.18em] text-slate-50 tabular-nums leading-none">
              {patient.timeRemainingLabel}
            </div>
            <div className="mt-2 text-xs sm:text-sm text-slate-300 leading-snug">
              {patient.status === 'red'
                ? `Overdue by ${formatDurationFromSeconds(patient.overdueBySeconds)}`
                : `${patient.minutesRemaining ?? '--'} min until next turn`}
            </div>
          </div>

          <div className="grid gap-2 sm:gap-3 rounded-2xl border border-white/8 bg-slate-950/50 p-3 sm:p-4 text-xs sm:text-sm text-slate-200">
            <div className="flex items-center justify-between gap-3 sm:gap-4">
              <span className="text-slate-400">Risk level</span>
              <span className="font-semibold text-slate-50 text-right">{patient.risk_level}</span>
            </div>
            <div className="flex items-center justify-between gap-3 sm:gap-4">
              <span className="text-slate-400">Last turn</span>
              <span className="font-semibold text-slate-50 text-right">{formatClock(patient.last_turn_time)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 sm:gap-4">
              <span className="text-slate-400">Next due</span>
              <span className="font-semibold text-slate-50 text-right">{formatClock(patient.next_turn_due)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 sm:gap-4">
              <span className="text-slate-400">Turn interval</span>
              <span className="font-semibold text-slate-50 text-right">{getRiskIntervalMinutes(patient)} min</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => confirmTurn(patient.id)}
          disabled={isSaving}
          className="mt-4 sm:mt-5 flex w-full items-center justify-center gap-3 rounded-2xl border border-white/10 bg-slate-50 px-4 py-3 sm:py-4 text-sm sm:text-lg font-semibold text-slate-950 transition hover:-translate-y-0.5 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? 'Confirming...' : 'Confirm Turn'}
        </button>
      </article>
    );
  });

  return (
    <div className="safe-turn-shell text-slate-50">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-3 py-3 sm:px-6 lg:px-8 lg:py-6">
        {/* Header with User Info */}
        <header className="rounded-[24px] sm:rounded-[32px] border border-white/10 bg-slate-950/70 p-4 sm:p-5 shadow-[0_24px_90px_rgba(2,6,23,0.55)] backdrop-blur sm:p-6 mb-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:w-auto">
              <div className="flex items-center gap-3">
                <img src="/images/logo.png" alt="SafeTurn logo" className="h-10 sm:h-12 w-auto object-contain" />
                <div>
                  <h1 className="text-xl sm:text-2xl font-semibold text-slate-50">SafeTurn</h1>
                  <p className="text-slate-400 text-xs sm:text-sm">{user.full_name} ({user.role})</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3 w-full sm:w-auto">
              <button
                onClick={onShowRegisterPatient}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-3 sm:px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_10px_25px_rgba(255,255,255,0.12)] transition duration-200 hover:-translate-y-0.5 hover:bg-slate-100 active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-white/60"
              >
                + Add Patient
              </button>
              <button
                onClick={onLogout}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-3 sm:px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_25px_rgba(2,6,23,0.35)] transition duration-200 hover:-translate-y-0.5 hover:bg-slate-700 active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-slate-300/50"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        <header className="rounded-[24px] sm:rounded-[32px] border border-white/10 bg-slate-950/70 p-4 sm:p-5 shadow-[0_24px_90px_rgba(2,6,23,0.55)] backdrop-blur sm:p-6">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-slate-300">
                SafeTurn Hospital Workflow
              </div>
              <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl lg:text-6xl">
                High-visibility turn management for bedside teams.
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                Live patient cards update every 30 seconds, keep countdowns visible from a distance, and trigger an audible alert when a bed becomes overdue.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 xl:min-w-[24rem]">
              <div className="rounded-2xl border border-[#22c55e]/35 bg-[#22c55e]/10 p-3 sm:p-4 text-center">
                <div className="text-[10px] sm:text-xs uppercase tracking-[0.18em] sm:tracking-[0.28em] text-[#bbf7d0]">Green</div>
                <div className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-semibold tabular-nums text-white">{statusSummary.green}</div>
                <div className="mt-1 text-[10px] sm:text-sm text-slate-200 leading-tight">Recently turned</div>
              </div>
              <div className="rounded-2xl border border-[#f59e0b]/35 bg-[#f59e0b]/10 p-3 sm:p-4 text-center">
                <div className="text-[10px] sm:text-xs uppercase tracking-[0.18em] sm:tracking-[0.28em] text-[#fde68a]">Amber</div>
                <div className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-semibold tabular-nums text-white">{statusSummary.yellow}</div>
                <div className="mt-1 text-[10px] sm:text-sm text-slate-200 leading-tight">Due soon</div>
              </div>
              <div className="rounded-2xl border border-[#ef4444]/35 bg-[#ef4444]/10 p-3 sm:p-4 text-center">
                <div className="text-[10px] sm:text-xs uppercase tracking-[0.18em] sm:tracking-[0.28em] text-[#fecaca]">Red</div>
                <div className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-semibold tabular-nums text-white">{statusSummary.red}</div>
                <div className="mt-1 text-[10px] sm:text-sm text-slate-200 leading-tight">Overdue</div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm text-slate-300">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Refresh every 30 seconds</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Live countdown: {new Date(clock).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">Last sync: {lastUpdated ? formatClock(lastUpdated) : 'Waiting...'}</span>
            </div>

            <button
              type="button"
              onClick={refreshPatients}
              className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
            >
              Refresh now
            </button>
          </div>
        </header>

        <main className="mt-5 flex-1">
          {error ? (
            <div className="mb-5 rounded-2xl border border-[#ef4444]/35 bg-[#ef4444]/10 px-4 py-3 text-sm text-[#fecaca]">
              {error}
            </div>
          ) : null}

          {notice ? (
            <div className={`mb-5 rounded-2xl border px-4 py-3 text-sm ${notice.type === 'success' ? 'border-[#22c55e]/35 bg-[#22c55e]/10 text-[#dcfce7]' : 'border-[#ef4444]/35 bg-[#ef4444]/10 text-[#fecaca]'}`}>
              {notice.message}
            </div>
          ) : null}

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-80 animate-pulse rounded-[28px] border border-white/10 bg-white/5" />
              ))}
            </div>
          ) : livePatients.length === 0 ? (
            <div className="rounded-[28px] border border-white/10 bg-slate-950/70 p-10 text-center text-slate-300">
              <p className="mb-4">No patients are configured yet.</p>
              <button
                onClick={onShowRegisterPatient}
                className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition safe-turn-glow-green"
              >
                Register First Patient
              </button>
            </div>
          ) : (
            <div className="safe-turn-scrollbar grid gap-4 md:grid-cols-2 xl:grid-cols-3">{cards}</div>
          )}
        </main>

        <footer className="mt-6 flex flex-col gap-2 border-t border-white/10 py-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <span>Designed for large-screen nurse stations and bedside mobile use.</span>
          <span>Colors: green, amber, red for immediate turn priority recognition.</span>
        </footer>
      </div>
    </div>
  );
};

export default PatientDashboard;
