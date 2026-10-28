import { useCallback, useEffect, useState } from 'react';
import api, { getCsrfCookie } from './api';
import './App.css';

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <path d="M20 34S5 25.4 5 14.7A8.7 8.7 0 0 1 20 9.5a8.7 8.7 0 0 1 15 5.2C35 25.4 20 34 20 34Z" />
        <path d="M11.5 20h5l2.5-5 4 10 2.5-5h3" />
      </svg>
    </span>
  );
}

function ThemeButton({ theme, onToggle }) {
  const isDark = theme === 'dark';

  return (
    <button
      className="theme-button"
      type="button"
      onClick={onToggle}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      {isDark ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.1 15.4A8.5 8.5 0 0 1 8.6 3.9 8.5 8.5 0 1 0 20.1 15.4Z" />
        </svg>
      )}
    </button>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggleVisibility,
  autoComplete,
  error,
  disabled,
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`password-wrap${error ? ' has-error' : ''}`}>
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          required
        />
        <button
          className="password-toggle"
          type="button"
          onClick={onToggleVisibility}
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={visible}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </div>
  );
}

function validateForm(form, isRegister) {
  const errors = {};
  const email = form.email.trim();

  if (isRegister && !form.name.trim()) {
    errors.name = 'Enter your name.';
  }
  if (!email) {
    errors.email = 'Enter your email address.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!form.password) {
    errors.password = 'Enter your password.';
  } else if (isRegister) {
    if (form.password.length < 8) {
      errors.password = 'Use at least 8 characters.';
    } else if (!/[a-z]/.test(form.password) || !/[A-Z]/.test(form.password) || !/\d/.test(form.password)) {
      errors.password = 'Include uppercase and lowercase letters, and a number.';
    }
  }
  if (isRegister && form.password !== form.passwordConfirmation) {
    errors.passwordConfirmation = 'Passwords do not match.';
  }

  return errors;
}

function AuthForm({ mode, onModeChange, onAuthenticated, initialError }) {
  const isRegister = mode === 'register';
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    passwordConfirmation: '',
  });
  const [visiblePasswords, setVisiblePasswords] = useState({
    password: false,
    passwordConfirmation: false,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(initialError);
  const [formNotice, setFormNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setFormError('');
    setFormNotice('');
  }

  function togglePassword(field) {
    setVisiblePasswords((current) => ({ ...current, [field]: !current[field] }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = validateForm(form, isRegister);
    setFieldErrors(errors);
    setFormError('');
    setFormNotice('');

    if (Object.keys(errors).length > 0) {
      setFormError('Please review the highlighted fields and try again.');
      return;
    }

    setSubmitting(true);
    try {
      await getCsrfCookie();
      const response = isRegister
        ? await api.post('/register', {
          name: form.name,
          email: form.email.trim(),
          password: form.password,
          password_confirmation: form.passwordConfirmation,
        })
        : await api.post('/login', {
          email: form.email.trim(),
          password: form.password,
        });

      onAuthenticated(response.data.data);
    } catch (error) {
      if (error.response?.status === 422) {
        const validationErrors = error.response.data?.errors || {};
        const mappedErrors = {};

        Object.entries(validationErrors).forEach(([field, messages]) => {
          const fieldName = field === 'password_confirmation' ? 'passwordConfirmation' : field;
          const message = Array.isArray(messages) ? messages[0] : messages;
          if (typeof message === 'string') {
            mappedErrors[fieldName] = message;
          }
        });

        setFieldErrors(mappedErrors);
        setFormError('Please review the highlighted fields and try again.');
      } else if (!isRegister && error.response?.status === 401) {
        setFormError('The email address or password is incorrect.');
      } else {
        setFormError('We couldn’t complete your request. Check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode) {
    setFormError('');
    setFormNotice('');
    setFieldErrors({});
    setForm({ name: '', email: '', password: '', passwordConfirmation: '' });
    onModeChange(nextMode);
  }

  return (
    <section className="auth-card" aria-labelledby="auth-title">
      <div className="auth-heading">
        <span className="eyebrow">YOUR WELLNESS, IN SYNC</span>
        <h1 id="auth-title">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p>
          {isRegister
            ? 'Start building healthier habits, one day at a time.'
            : 'Sign in to continue your wellness journey.'}
        </p>
      </div>

      <div className="auth-tabs" role="tablist" aria-label="Account access">
        <button
          type="button"
          role="tab"
          id="login-tab"
          aria-selected={!isRegister}
          aria-controls="auth-panel"
          onClick={() => changeMode('login')}
          disabled={submitting}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          id="register-tab"
          aria-selected={isRegister}
          aria-controls="auth-panel"
          onClick={() => changeMode('register')}
          disabled={submitting}
        >
          Create account
        </button>
      </div>

      <form id="auth-panel" role="tabpanel" aria-labelledby={isRegister ? 'register-tab' : 'login-tab'} onSubmit={handleSubmit} noValidate>
        {formError && <p className="form-alert" role="alert">{formError}</p>}
        {formNotice && <p className="form-notice" role="status">{formNotice}</p>}

        {isRegister && (
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={updateField}
              autoComplete="name"
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'name-error' : undefined}
              maxLength={255}
              required
            />
            {fieldErrors.name && <span className="field-error" id="name-error">{fieldErrors.name}</span>}
          </div>
        )}

        <div className="field">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={updateField}
            autoComplete="email"
            disabled={submitting}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            maxLength={255}
            required
          />
          {fieldErrors.email && <span className="field-error" id="email-error">{fieldErrors.email}</span>}
        </div>

        <PasswordField
          id="password"
          label="Password"
          value={form.password}
          onChange={updateField}
          disabled={submitting}
          visible={visiblePasswords.password}
          onToggleVisibility={() => togglePassword('password')}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          error={fieldErrors.password}
        />

        {isRegister && (
          <>
            <p className="password-hint">At least 8 characters, with uppercase, lowercase, and a number.</p>
            <PasswordField
              id="passwordConfirmation"
              label="Confirm password"
              value={form.passwordConfirmation}
              onChange={updateField}
              disabled={submitting}
              visible={visiblePasswords.passwordConfirmation}
              onToggleVisibility={() => togglePassword('passwordConfirmation')}
              autoComplete="new-password"
              error={fieldErrors.passwordConfirmation}
            />
          </>
        )}

        <button className="submit-button" type="submit" disabled={submitting} aria-busy={submitting}>
          {submitting ? (
            <>
              <span className="spinner" aria-hidden="true" />
              {isRegister ? 'Creating account…' : 'Signing in…'}
            </>
          ) : (
            isRegister ? 'Create account' : 'Sign in'
          )}
        </button>
      </form>

      <p className="form-footnote">
        Your health information stays private and is only available to you.
      </p>
    </section>
  );
}

const dashboardNavigation = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'health-records', label: 'Health Records', icon: 'records' },
  { id: 'wellness-goals', label: 'Wellness Goals', icon: 'goals' },
  { id: 'recommendations', label: 'Recommendations', icon: 'recommendations' },
  { id: 'profile', label: 'Profile', icon: 'profile' },
];

function DashboardIcon({ name }) {
  const paths = {
    dashboard: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    records: <><path d="M7 3.5h7l4 4v13H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z" /><path d="M14 3.5v5h5M9 13h6M9 16.5h6" /></>,
    goals: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><path d="m12 12 6-6" /></>,
    recommendations: <><path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
    profile: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
    activity: <><path d="M3 12h4l2.2-5 4.1 10 2.2-5H21" /></>,
    completed: <><path d="m5 12.5 4.2 4.2L19 7" /><circle cx="12" cy="12" r="9" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
  };

  return (
    <svg className="dashboard-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function EmptyState({ icon, title, children }) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon"><DashboardIcon name={icon} /></span>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

function getHealthRecordErrorMessage(error, fallback) {
  if (!error.response) {
    return 'Unable to connect to HealthSync. Check your connection and try again.';
  }

  if (error.response.status === 401) {
    return 'Your session has expired. Please sign in again.';
  }

  if (error.response.status === 404) {
    return 'This health record could not be found. Refresh your records and try again.';
  }

  if (error.response.status === 403) {
    return 'You do not have permission to access this health record.';
  }

  if (error.response.status === 419) {
    return 'Your security session expired. Please try again.';
  }

  if (error.response.status === 429) {
    return 'Too many requests. Please wait a moment and try again.';
  }

  if (error.response.status >= 500) {
    return 'HealthSync is temporarily unavailable. Please try again shortly.';
  }

  return fallback;
}

function isHealthRecord(value) {
  return value
    && (typeof value.id === 'number' || typeof value.id === 'string')
    && typeof value.record_type === 'string'
    && typeof value.record_date === 'string'
    && (value.notes === null || typeof value.notes === 'string');
}

function isGoal(value) {
  return value
    && (typeof value.id === 'number' || typeof value.id === 'string')
    && typeof value.metric === 'string'
    && (value.activity_type === null || typeof value.activity_type === 'string')
    && typeof value.period === 'string'
    && typeof value.target_value === 'number'
    && typeof value.is_active === 'boolean';
}

function isActivity(value) {
  return value
    && (typeof value.id === 'number' || typeof value.id === 'string')
    && typeof value.activity_type === 'string'
    && typeof value.started_at === 'string'
    && typeof value.duration_seconds === 'number'
    && typeof value.distance_m === 'number';
}

function sameLocalDay(first, second) {
  return first.getFullYear() === second.getFullYear()
    && first.getMonth() === second.getMonth()
    && first.getDate() === second.getDate();
}

function computeGoalProgress(goal, activities, now = new Date()) {
  const targetSeconds = Math.max(0, Math.floor(goal.target_value));
  const windowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  let achievedSeconds = 0;

  for (const activity of activities) {
    if (goal.activity_type !== null && activity.activity_type !== goal.activity_type) {
      continue;
    }

    const startedAt = new Date(activity.started_at);

    if (Number.isNaN(startedAt.getTime()) || startedAt > now) {
      continue;
    }

    const withinPeriod = goal.period === 'daily'
      ? sameLocalDay(startedAt, now)
      : startedAt >= windowStart;

    if (!withinPeriod || !Number.isFinite(activity.duration_seconds)) {
      continue;
    }

    achievedSeconds += Math.max(0, Math.floor(activity.duration_seconds));
  }

  return {
    achievedSeconds,
    targetSeconds,
    fraction: targetSeconds > 0 ? Math.min(1, achievedSeconds / targetSeconds) : 0,
    complete: targetSeconds > 0 && achievedSeconds >= targetSeconds,
  };
}

function formatDurationMinutes(seconds) {
  const minutes = Math.round(Math.max(0, seconds) / 60);

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;

  return remainder === 0 ? `${hours} h` : `${hours} h ${remainder} min`;
}

function goalTypeLabel(goal) {
  if (goal.activity_type === null) {
    return 'Walking & jogging';
  }

  return goal.activity_type === 'walking' ? 'Walking' : 'Jogging';
}

function activityTypeLabel(activity) {
  return activity.activity_type === 'walking' ? 'Walking' : 'Jogging';
}

function HealthRecordsPage({ onSessionExpired }) {
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [recordActionError, setRecordActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [recordFilter, setRecordFilter] = useState('all');
  const [dialogMode, setDialogMode] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState('');
  const [form, setForm] = useState({ record_type: '', record_date: '', notes: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchRecords() {
      setIsLoading(true);
      setLoadError('');

      try {
        const response = await api.get('/health-records');
        const responseRecords = response.data?.data;
        if (!Array.isArray(responseRecords) || !responseRecords.every(isHealthRecord)) {
          throw new Error('The health records response was not in the expected format.');
        }
        if (!cancelled) {
          setRecords(responseRecords);
        }
      } catch (error) {
        if (!cancelled) {
          if (error.response?.status === 401) {
            onSessionExpired();
          } else {
            setLoadError(error.message === 'The health records response was not in the expected format.'
              ? 'HealthSync returned health records in an unexpected format.'
              : getHealthRecordErrorMessage(error, 'Unable to load health records. Please try again.'));
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchRecords();
    return () => {
      cancelled = true;
    };
  }, [onSessionExpired, refreshVersion]);

  const visibleRecords = records.filter((record) => {
    const search = searchTerm.trim().toLowerCase();
    const matchesSearch = !search
      || record.record_type.toLowerCase().includes(search)
      || (record.notes || '').toLowerCase().includes(search)
      || record.record_date.includes(search);
    const normalizedType = record.record_type.toLowerCase();
    const matchesFilter = recordFilter === 'all'
      || (recordFilter === 'appointments' && normalizedType.includes('appointment'))
      || (recordFilter === 'documents' && normalizedType.includes('document'))
      || (recordFilter === 'other' && !normalizedType.includes('appointment') && !normalizedType.includes('document'));
    return matchesSearch && matchesFilter;
  });

  function openCreateDialog() {
    setSuccessMessage('');
    setRecordActionError('');
    setForm({ record_type: '', record_date: '', notes: '' });
    setFieldErrors({});
    setDialogError('');
    setDialogMode('create');
  }

  function openEditDialog(record) {
    setSuccessMessage('');
    setRecordActionError('');
    setSelectedRecord(record);
    setForm({
      record_type: record.record_type,
      record_date: record.record_date,
      notes: record.notes || '',
    });
    setFieldErrors({});
    setDialogError('');
    setDialogMode('edit');
  }

  async function openViewDialog(record) {
    setSelectedRecord(null);
    setDialogError('');
    setDialogMode('view');
    setDialogLoading(true);
    try {
      const response = await api.get(`/health-records/${record.id}`);
      const responseRecord = response.data?.data;
      if (!isHealthRecord(responseRecord) || String(responseRecord.id) !== String(record.id)) {
        throw new Error('The health record response was not in the expected format.');
      }
      setSelectedRecord(responseRecord);
    } catch (error) {
      if (error.response?.status === 401) {
        onSessionExpired();
      } else {
        setDialogError(error.message === 'The health record response was not in the expected format.'
          ? 'HealthSync returned this record in an unexpected format.'
          : getHealthRecordErrorMessage(error, 'Unable to load this health record. Please try again.'));
      }
    } finally {
      setDialogLoading(false);
    }
  }

  function closeDialog() {
    if (saving || dialogLoading) return;
    setDialogMode('');
    setSelectedRecord(null);
    setDialogError('');
    setFieldErrors({});
    setSuccessMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = {};
    if (!form.record_type.trim()) errors.record_type = 'Enter a record type.';
    if (!form.record_date) errors.record_date = 'Choose a record date.';
    setFieldErrors(errors);
    setDialogError('');
    setRecordActionError('');
    setSuccessMessage('');
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      await getCsrfCookie();
      const payload = {
        record_type: form.record_type.trim(),
        record_date: form.record_date,
        notes: form.notes.trim() || null,
      };

      const wasEditing = dialogMode === 'edit' && selectedRecord;
      if (wasEditing) {
        await api.put(`/health-records/${selectedRecord.id}`, payload);
      } else {
        await api.post('/health-records', payload);
      }

      setRecordActionError('');
      setSuccessMessage(wasEditing ? 'Health record updated.' : 'Health record added.');
      setDialogMode('');
      setSelectedRecord(null);
      setFieldErrors({});
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      if (error.response?.status === 401) {
        onSessionExpired();
      } else if (error.response?.status === 422) {
        const validationErrors = error.response.data?.errors || {};
        const mappedErrors = {};
        ['record_type', 'record_date', 'notes'].forEach((field) => {
          const message = validationErrors[field]?.[0];
          if (typeof message === 'string') mappedErrors[field] = message;
        });
        setFieldErrors(mappedErrors);
        setDialogError('Please review the highlighted fields and try again.');
      } else {
        setDialogError(getHealthRecordErrorMessage(error, dialogMode === 'edit'
          ? 'Unable to update this health record. Please try again.'
          : 'Unable to add this health record. Please try again.'));
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(record) {
    if (!window.confirm(`Delete the health record "${record.record_type}"? This cannot be undone.`)) return;

    setDeletingId(record.id);
    setRecordActionError('');
    setSuccessMessage('');
    try {
      await getCsrfCookie();
      await api.delete(`/health-records/${record.id}`);
      setSuccessMessage('Health record deleted.');
      setDialogMode('');
      setSelectedRecord(null);
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      if (error.response?.status === 401) {
        onSessionExpired();
      } else {
        setRecordActionError(getHealthRecordErrorMessage(error, 'Unable to delete this health record. Please try again.'));
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="dashboard-content records-content">
      <header className="records-page-heading">
        <div>
          <span className="eyebrow">YOUR INFORMATION</span>
          <h1>Health Records</h1>
          <p>Keep your personal health information organized in one place.</p>
        </div>
        <button className="add-record-button" type="button" onClick={openCreateDialog}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>Add Health Record</span>
        </button>
      </header>

      <section className="records-toolbar" aria-label="Health record search and filters">
        <label className="records-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <input
            type="search"
            placeholder="Search health records"
            aria-label="Search health records"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </label>
        <label className="records-filter">
          <span className="records-filter-label">Filter</span>
          <select aria-label="Filter health records" value={recordFilter} onChange={(event) => setRecordFilter(event.target.value)}>
            <option value="all">All record types</option>
            <option value="appointments">Appointments</option>
            <option value="documents">Documents</option>
            <option value="other">Other records</option>
          </select>
        </label>
      </section>

      {(loadError || recordActionError) && <p className="form-alert records-alert" role="alert">{loadError || recordActionError}</p>}
      {successMessage && <p className="form-notice records-success" role="status">{successMessage}</p>}

      <section className="records-table-panel" aria-label="Health records">
        <div className="records-table-scroll">
          <table className="records-table">
            <thead>
              <tr>
                <th scope="col">Record type</th>
                <th scope="col">Record date</th>
                <th scope="col">Notes</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan="4"><div className="records-loading" role="status"><span className="spinner" />Loading health records…</div></td></tr>
              ) : loadError ? (
                <tr>
                  <td colSpan="4">
                    <div className="records-inline-error">
                      <span>Records could not be loaded.</span>
                      <button type="button" onClick={() => setRefreshVersion((version) => version + 1)}>Try again</button>
                    </div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    <div className="records-empty-state">
                      <span className="records-empty-icon"><DashboardIcon name="records" /></span>
                      <h2>No health records yet</h2>
                      <p>Your health records will appear here when you add your first record.</p>
                    </div>
                  </td>
                </tr>
              ) : visibleRecords.length === 0 ? (
                <tr><td colSpan="4"><div className="records-inline-error">No records match your search or filter.</div></td></tr>
              ) : visibleRecords.map((record) => (
                <tr key={record.id}>
                  <td><strong className="record-type">{record.record_type}</strong></td>
                  <td>{record.record_date}</td>
                  <td className="record-notes">{record.notes || '—'}</td>
                  <td>
                    <div className="record-actions">
                      <button type="button" onClick={() => openViewDialog(record)} disabled={deletingId !== null}>View</button>
                      <button type="button" onClick={() => openEditDialog(record)} disabled={deletingId !== null}>Edit</button>
                      <button type="button" className="record-delete-button" onClick={() => handleDelete(record)} disabled={deletingId !== null}>
                        {deletingId === record.id ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="records-disclaimer">HealthSync provides wellness support, not medical advice.</p>

      {dialogMode && (
        <div className="record-dialog-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}>
          <section className="record-dialog" role="dialog" aria-modal="true" aria-labelledby="record-dialog-title">
            <header className="record-dialog-header">
              <div>
                <span className="panel-kicker">YOUR INFORMATION</span>
                <h2 id="record-dialog-title">{dialogMode === 'view' ? 'Health Record' : dialogMode === 'edit' ? 'Edit Health Record' : 'Add Health Record'}</h2>
              </div>
              <button className="record-dialog-close" type="button" onClick={closeDialog} disabled={dialogLoading || saving} aria-label="Close dialog">×</button>
            </header>

            {dialogError && <p className="form-alert" role="alert">{dialogError}</p>}
            {dialogMode === 'view' ? (
              dialogLoading ? (
                <div className="records-loading" role="status"><span className="spinner" />Loading record…</div>
              ) : selectedRecord ? (
                <dl className="record-detail-list">
                  <div><dt>Record type</dt><dd>{selectedRecord.record_type}</dd></div>
                  <div><dt>Record date</dt><dd>{selectedRecord.record_date}</dd></div>
                  <div><dt>Notes</dt><dd>{selectedRecord.notes || 'No notes added.'}</dd></div>
                </dl>
              ) : null
            ) : (
              <form className="record-form" onSubmit={handleSubmit} noValidate>
                <div className="field">
                  <label htmlFor="record-type">Record type</label>
                  <input
                    id="record-type"
                    name="record_type"
                    type="text"
                    maxLength={255}
                    value={form.record_type}
                    onChange={(event) => {
                      setForm((current) => ({ ...current, record_type: event.target.value }));
                      setFieldErrors((current) => ({ ...current, record_type: undefined }));
                      setDialogError('');
                    }}
                    aria-invalid={Boolean(fieldErrors.record_type)}
                    aria-describedby={fieldErrors.record_type ? 'record-type-error' : undefined}
                    required
                  />
                  {fieldErrors.record_type && <span className="field-error" id="record-type-error">{fieldErrors.record_type}</span>}
                </div>
                <div className="field">
                  <label htmlFor="record-date">Record date</label>
                  <input
                    id="record-date"
                    name="record_date"
                    type="date"
                    value={form.record_date}
                    onChange={(event) => {
                      setForm((current) => ({ ...current, record_date: event.target.value }));
                      setFieldErrors((current) => ({ ...current, record_date: undefined }));
                      setDialogError('');
                    }}
                    aria-invalid={Boolean(fieldErrors.record_date)}
                    aria-describedby={fieldErrors.record_date ? 'record-date-error' : undefined}
                    required
                  />
                  {fieldErrors.record_date && <span className="field-error" id="record-date-error">{fieldErrors.record_date}</span>}
                </div>
                <div className="field">
                  <label htmlFor="record-notes">Notes <span className="optional-label">(optional)</span></label>
                  <textarea
                    id="record-notes"
                    name="notes"
                    rows="4"
                    value={form.notes}
                    onChange={(event) => {
                      setForm((current) => ({ ...current, notes: event.target.value }));
                      setFieldErrors((current) => ({ ...current, notes: undefined }));
                      setDialogError('');
                    }}
                    aria-invalid={Boolean(fieldErrors.notes)}
                    aria-describedby={fieldErrors.notes ? 'record-notes-error' : undefined}
                  />
                  {fieldErrors.notes && <span className="field-error" id="record-notes-error">{fieldErrors.notes}</span>}
                </div>
                <div className="record-form-actions">
                  <button className="record-cancel-button" type="button" onClick={closeDialog} disabled={saving}>Cancel</button>
                  <button className="add-record-button" type="submit" disabled={saving} aria-busy={saving}>
                    {saving && <span className="spinner" aria-hidden="true" />}
                    {saving ? 'Saving…' : dialogMode === 'edit' ? 'Save changes' : 'Add record'}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function WellnessGoalsPage({ onSessionExpired }) {
  const emptyForm = { title: '', activity_type: 'both', period: 'daily', target_minutes: '30' };
  const [goals, setGoals] = useState([]);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [dialogMode, setDialogMode] = useState('');
  const [editingGoal, setEditingGoal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [dialogError, setDialogError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyGoalId, setBusyGoalId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchGoalData() {
      setIsLoading(true);
      setLoadError('');

      try {
        const [goalsResponse, activitiesResponse] = await Promise.all([
          api.get('/goals'),
          api.get('/activities'),
        ]);
        const responseGoals = goalsResponse.data?.data;
        const responseActivities = activitiesResponse.data?.data;

        if (!Array.isArray(responseGoals) || !responseGoals.every(isGoal)
          || !Array.isArray(responseActivities) || !responseActivities.every(isActivity)) {
          throw new Error('The goals response was not in the expected format.');
        }

        if (!cancelled) {
          setGoals(responseGoals);
          setActivities(responseActivities);
        }
      } catch (error) {
        if (!cancelled) {
          if (error.response?.status === 401) {
            onSessionExpired();
          } else {
            setLoadError(getHealthRecordErrorMessage(error, 'Unable to load your goals. Please try again.'));
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchGoalData();
    return () => {
      cancelled = true;
    };
  }, [onSessionExpired, refreshVersion]);

  const activeGoals = goals.filter((goal) => goal.is_active);
  const pausedGoals = goals.filter((goal) => !goal.is_active);
  const completedCount = activeGoals.filter((goal) => computeGoalProgress(goal, activities).complete).length;
  const summaries = [
    { label: 'Total Goals', value: String(goals.length), note: goals.length === 0 ? 'No goals created' : `${pausedGoals.length} paused` },
    { label: 'In Progress', value: String(activeGoals.length - completedCount), note: 'Active right now' },
    { label: 'Completed', value: String(completedCount), note: 'Target reached this period' },
  ];

  function openCreateDialog() {
    setEditingGoal(null);
    setForm(emptyForm);
    setFieldErrors({});
    setDialogError('');
    setDialogMode('create');
  }

  function openEditDialog(goal) {
    setEditingGoal(goal);
    setForm({
      title: goal.title ?? '',
      activity_type: goal.activity_type ?? 'both',
      period: goal.period,
      target_minutes: String(Math.round(goal.target_value / 60)),
    });
    setFieldErrors({});
    setDialogError('');
    setDialogMode('edit');
  }

  function closeDialog() {
    setDialogMode('');
    setEditingGoal(null);
    setDialogError('');
    setFieldErrors({});
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setDialogError('');

    const trimmedTitle = form.title.trim();
    const minutes = form.target_minutes.trim() === '' ? Number.NaN : Number(form.target_minutes);
    const errors = {};

    if (!Number.isFinite(minutes) || minutes <= 0) {
      errors.target_minutes = 'Enter a target greater than zero minutes.';
    } else {
      const maxMinutes = form.period === 'daily' ? 1440 : 10080;
      if (Math.round(minutes * 60) > maxMinutes * 60) {
        errors.target_minutes = `A ${form.period} goal cannot exceed ${maxMinutes.toLocaleString()} minutes.`;
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      title: trimmedTitle || null,
      metric: 'duration',
      activity_type: form.activity_type === 'both' ? null : form.activity_type,
      period: form.period,
      target_value: Math.round(minutes * 60),
    };

    setSaving(true);

    try {
      await getCsrfCookie();
      if (dialogMode === 'edit' && editingGoal) {
        await api.patch(`/goals/${editingGoal.id}`, payload);
      } else {
        await api.post('/goals', payload);
      }
      closeDialog();
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      if (error.response?.status === 401) {
        onSessionExpired();
        return;
      }
      const responseErrors = error.response?.status === 422 ? error.response.data?.errors ?? {} : {};
      const mapped = {};
      if (responseErrors.title) mapped.title = responseErrors.title[0];
      if (responseErrors.target_value) mapped.target_minutes = responseErrors.target_value[0];
      setFieldErrors(mapped);
      if (Object.keys(mapped).length === 0) {
        setDialogError(getHealthRecordErrorMessage(error, 'Unable to save this goal. Please try again.'));
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleGoal(goal) {
    setBusyGoalId(goal.id);
    setActionError('');

    try {
      await getCsrfCookie();
      await api.patch(`/goals/${goal.id}`, { is_active: !goal.is_active });
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      if (error.response?.status === 401) {
        onSessionExpired();
      } else {
        setActionError(getHealthRecordErrorMessage(error, 'Unable to update this goal. Please try again.'));
      }
    } finally {
      setBusyGoalId(null);
    }
  }

  async function deleteGoal(goal) {
    const label = goal.title?.trim() || goalTypeLabel(goal);
    if (!window.confirm(`Delete the goal "${label}"? This cannot be undone.`)) {
      return;
    }

    setBusyGoalId(goal.id);
    setActionError('');

    try {
      await getCsrfCookie();
      await api.delete(`/goals/${goal.id}`);
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      if (error.response?.status === 401) {
        onSessionExpired();
      } else {
        setActionError(getHealthRecordErrorMessage(error, 'Unable to delete this goal. Please try again.'));
      }
    } finally {
      setBusyGoalId(null);
    }
  }

  return (
    <div className="dashboard-content goals-content">
      <header className="records-page-heading">
        <div>
          <span className="eyebrow">YOUR WELLNESS</span>
          <h1>Wellness Goals</h1>
          <p>Set daily or weekly active-minute targets for your walks and jogs.</p>
        </div>
        <button className="add-record-button" type="button" onClick={openCreateDialog}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>Create Goal</span>
        </button>
      </header>

      {actionError && <p className="form-alert dashboard-alert" role="alert">{actionError}</p>}

      <section className="goal-summary-grid" aria-label="Goal summary">
        {summaries.map(({ label, value, note }, index) => (
          <article className="goal-summary-card" key={label}>
            <span className={`goal-summary-icon goal-summary-icon-${index + 1}`}>
              <DashboardIcon name={index === 2 ? 'completed' : 'goals'} />
            </span>
            <span className="goal-summary-label">{label}</span>
            <strong className="goal-summary-value">{value}</strong>
            <span className="goal-summary-note">{note}</span>
          </article>
        ))}
      </section>

      <section className="goals-section" aria-labelledby="goals-list-title">
        <div className="goals-section-heading">
          <div>
            <span className="panel-kicker">YOUR PLAN</span>
            <h2 id="goals-list-title">Your goals</h2>
          </div>
          <span className="panel-status">{goals.length === 0 ? 'No goals yet' : `${activeGoals.length} active`}</span>
        </div>

        {isLoading ? (
          <div className="records-loading" role="status">
            <span className="spinner" aria-hidden="true" />
            <p>Loading your goals…</p>
          </div>
        ) : loadError ? (
          <div className="records-empty-state">
            <h2>Goals could not be loaded</h2>
            <p>{loadError}</p>
            <button className="add-record-button" type="button" onClick={() => setRefreshVersion((version) => version + 1)}>Retry</button>
          </div>
        ) : goals.length === 0 ? (
          <div className="goal-card-empty">
            <span className="goal-empty-icon"><DashboardIcon name="goals" /></span>
            <h3>No wellness goals yet</h3>
            <p>Create a daily or weekly duration goal and your progress will appear here.</p>
            <button className="add-record-button" type="button" onClick={openCreateDialog}>Create your first goal</button>
          </div>
        ) : (
          <ul className="goal-card-list">
            {goals.map((goal) => {
              const progress = computeGoalProgress(goal, activities);
              const percent = Math.round(progress.fraction * 100);
              const periodLabel = goal.period === 'daily' ? 'today' : 'last 7 days';
              const label = goal.title?.trim() || goalTypeLabel(goal);

              return (
                <li className={`goal-card${goal.is_active ? '' : ' goal-card-paused'}`} key={goal.id}>
                  <div className="goal-card-main">
                    <div className="goal-card-heading">
                      <strong>{label}</strong>
                      {!goal.is_active && <span className="goal-paused-badge">Paused</span>}
                      {goal.is_active && progress.complete && <span className="goal-complete-badge">Reached</span>}
                    </div>
                    <span className="goal-card-meta">
                      {goalTypeLabel(goal)} · {goal.period === 'daily' ? 'Daily' : 'Weekly'} · target {formatDurationMinutes(goal.target_value)}
                    </span>
                    {goal.is_active ? (
                      <>
                        <div className="goal-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label={`${percent}% of goal reached`}>
                          <span className="goal-progress-fill" style={{ width: `${percent}%` }} />
                        </div>
                        <span className="goal-card-progress-label">
                          {formatDurationMinutes(progress.achievedSeconds)} of {formatDurationMinutes(progress.targetSeconds)} {periodLabel}
                        </span>
                      </>
                    ) : (
                      <span className="goal-card-progress-label">Progress is paused while this goal is inactive.</span>
                    )}
                  </div>
                  <div className="goal-card-actions">
                    <button className="record-cancel-button" type="button" onClick={() => openEditDialog(goal)} disabled={busyGoalId === goal.id}>Edit</button>
                    <button className="record-cancel-button" type="button" onClick={() => toggleGoal(goal)} disabled={busyGoalId === goal.id}>
                      {goal.is_active ? 'Pause' : 'Resume'}
                    </button>
                    <button className="record-delete-button" type="button" onClick={() => deleteGoal(goal)} disabled={busyGoalId === goal.id}>Delete</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {dialogMode && (
        <div className="record-dialog-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) {
            closeDialog();
          }
        }}>
          <section className="record-dialog" role="dialog" aria-modal="true" aria-labelledby="goal-dialog-title">
            <header className="record-dialog-header">
              <h2 id="goal-dialog-title">{dialogMode === 'edit' ? 'Edit Goal' : 'Create Goal'}</h2>
              <button className="record-dialog-close" type="button" onClick={closeDialog} disabled={saving} aria-label="Close dialog">×</button>
            </header>
            {dialogError && <p className="form-alert" role="alert">{dialogError}</p>}
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-field">
                <label htmlFor="goal-title">Title <span className="field-optional">(optional)</span></label>
                <input
                  id="goal-title"
                  type="text"
                  maxLength={60}
                  value={form.title}
                  onChange={(event) => {
                    setForm((current) => ({ ...current, title: event.target.value }));
                    setFieldErrors((current) => ({ ...current, title: undefined }));
                  }}
                  aria-invalid={Boolean(fieldErrors.title)}
                />
                {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
              </div>
              <div className="form-field">
                <label htmlFor="goal-activity-type">Activity</label>
                <select
                  id="goal-activity-type"
                  value={form.activity_type}
                  onChange={(event) => setForm((current) => ({ ...current, activity_type: event.target.value }))}
                >
                  <option value="both">Walking &amp; jogging</option>
                  <option value="walking">Walking only</option>
                  <option value="jogging">Jogging only</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="goal-period">Period</label>
                <select
                  id="goal-period"
                  value={form.period}
                  onChange={(event) => setForm((current) => ({ ...current, period: event.target.value }))}
                >
                  <option value="daily">Daily — resets each day</option>
                  <option value="weekly">Weekly — rolling 7 days</option>
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="goal-target">Target (minutes)</label>
                <input
                  id="goal-target"
                  type="number"
                  min="1"
                  max={form.period === 'daily' ? 1440 : 10080}
                  value={form.target_minutes}
                  onChange={(event) => {
                    setForm((current) => ({ ...current, target_minutes: event.target.value }));
                    setFieldErrors((current) => ({ ...current, target_minutes: undefined }));
                  }}
                  aria-invalid={Boolean(fieldErrors.target_minutes)}
                />
                {fieldErrors.target_minutes && <span className="field-error">{fieldErrors.target_minutes}</span>}
              </div>
              <div className="record-form-actions">
                <button className="record-cancel-button" type="button" onClick={closeDialog} disabled={saving}>Cancel</button>
                <button className="add-record-button" type="submit" disabled={saving} aria-busy={saving}>
                  {saving && <span className="spinner" aria-hidden="true" />}
                  {saving ? 'Saving…' : dialogMode === 'edit' ? 'Save changes' : 'Create goal'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      <p className="records-disclaimer">Goal progress is calculated from your saved activities. HealthSync provides wellness support, not medical advice.</p>
    </div>
  );
}

function WellnessRecommendationsPage({ onSessionExpired }) {
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function fetchRecommendations() {
      setIsLoading(true);
      setLoadError('');

      try {
        const response = await api.get('/recommendations');
        const payload = response.data?.data;

        if (!payload || typeof payload.status !== 'string' || !Array.isArray(payload.recommendations)) {
          throw new Error('The recommendations response was not in the expected format.');
        }

        if (!cancelled) {
          setResult(payload);
        }
      } catch (error) {
        if (!cancelled) {
          if (error.response?.status === 401) {
            onSessionExpired();
          } else {
            setLoadError(getHealthRecordErrorMessage(error, 'Unable to load recommendations. Please try again.'));
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchRecommendations();
    return () => {
      cancelled = true;
    };
  }, [onSessionExpired, refreshVersion]);

  const personalized = result?.status === 'ok';

  return (
    <div className="dashboard-content recommendations-content">
      <header className="records-page-heading">
        <div>
          <span className="eyebrow">WELLNESS SUPPORT</span>
          <h1>Wellness Recommendations</h1>
          <p>Suggestions generated from your saved activities.</p>
        </div>
      </header>

      <section className="recommendation-list" aria-label="Wellness recommendations">
        {isLoading ? (
          <div className="records-loading" role="status">
            <span className="spinner" aria-hidden="true" />
            <p>Preparing your recommendations…</p>
          </div>
        ) : loadError ? (
          <div className="records-empty-state">
            <h2>Recommendations could not be loaded</h2>
            <p>{loadError}</p>
            <button className="add-record-button" type="button" onClick={() => setRefreshVersion((version) => version + 1)}>Retry</button>
          </div>
        ) : result ? (
          <>
            <div className="recommendation-status-note" role="note">
              {personalized
                ? `Personalized from ${result.activity_count} saved activities using ${result.model?.method ?? 'activity analysis'}.`
                : `Personalization needs at least ${result.model?.minimum_activities ?? 'more'} saved activities — the guidance below is general.`}
            </div>
            {result.recommendations.map((recommendation) => (
              <article className="recommendation-card" key={recommendation.type}>
                <span className="recommendation-card-icon"><DashboardIcon name="recommendations" /></span>
                <div className="recommendation-card-body">
                  <h2>{recommendation.title}</h2>
                  <p>{recommendation.body}</p>
                  <span className="recommendation-card-evidence">{recommendation.evidence}</span>
                </div>
              </article>
            ))}
          </>
        ) : null}
      </section>
      <p className="records-disclaimer">Recommendations are general wellness guidance generated from your own activity data — not medical advice, diagnosis, or treatment.</p>
    </div>
  );
}

function ProfilePage({ user, theme, onThemeChange, onUserUpdated, onSessionExpired }) {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadVersion, setLoadVersion] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ name: '', email: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchProfile() {
      setIsLoading(true);
      setLoadError('');
      setProfile(null);

      try {
        const response = await api.get('/user');
        const profileData = response.data?.data;
        if (
          !profileData
          || profileData.id !== user.id
          || typeof profileData.name !== 'string'
          || typeof profileData.email !== 'string'
        ) {
          throw new Error('The profile response was not in the expected format.');
        }
        if (!cancelled) {
          setProfile(profileData);
          setForm({ name: profileData.name, email: profileData.email });
          onUserUpdated(profileData);
        }
      } catch (error) {
        if (!cancelled) {
          if (error.response?.status === 401) {
            onSessionExpired();
          } else if (error.message === 'The profile response was not in the expected format.') {
            setLoadError('HealthSync returned profile information in an unexpected format.');
          } else if (!error.response) {
            setLoadError('Unable to connect to HealthSync. Check your connection and try again.');
          } else if (error.response.status >= 500) {
            setLoadError('HealthSync is temporarily unavailable. Please try again shortly.');
          } else {
            setLoadError('Unable to load your profile. Please try again.');
          }
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchProfile();
    return () => {
      cancelled = true;
    };
  }, [loadVersion, onSessionExpired, onUserUpdated, user.id]);

  function startEditing() {
    if (!profile) return;
    setForm({ name: profile.name, email: profile.email });
    setFieldErrors({});
    setFormError('');
    setSuccessMessage('');
    setIsEditing(true);
  }

  function cancelEditing() {
    setForm({ name: profile.name, email: profile.email });
    setFieldErrors({});
    setFormError('');
    setIsEditing(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errors = {};
    if (!form.name.trim()) errors.name = 'Enter your name.';
    if (!form.email.trim()) {
      errors.email = 'Enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    setFieldErrors(errors);
    setFormError('');
    setSuccessMessage('');
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      await getCsrfCookie();
      const response = await api.patch('/user', {
        name: form.name.trim(),
        email: form.email.trim(),
      });
      const updatedProfile = response.data?.data;
      if (
        !updatedProfile
        || updatedProfile.id !== user.id
        || typeof updatedProfile.name !== 'string'
        || typeof updatedProfile.email !== 'string'
      ) {
        throw new Error('The profile response was not in the expected format.');
      }

      setProfile(updatedProfile);
      setForm({ name: updatedProfile.name, email: updatedProfile.email });
      onUserUpdated(updatedProfile);
      setIsEditing(false);
      setSuccessMessage('Your profile has been updated.');
    } catch (error) {
      if (error.response?.status === 401) {
        onSessionExpired();
      } else if (error.response?.status === 422) {
        const validationErrors = error.response.data?.errors || {};
        const mappedErrors = {};
        ['name', 'email'].forEach((field) => {
          const message = validationErrors[field]?.[0];
          if (typeof message === 'string') mappedErrors[field] = message;
        });
        setFieldErrors(mappedErrors);
        setFormError('Please review the highlighted fields and try again.');
      } else if (error.message === 'The profile response was not in the expected format.') {
        setFormError('HealthSync returned profile information in an unexpected format.');
      } else if (!error.response) {
        setFormError('Unable to connect to HealthSync. Check your connection and try again.');
      } else if (error.response.status >= 500) {
        setFormError('HealthSync is temporarily unavailable. Please try again shortly.');
      } else {
        setFormError('Unable to update your profile. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="dashboard-content profile-content">
      <header className="records-page-heading">
        <div>
          <span className="eyebrow">ACCOUNT SETTINGS</span>
          <h1>My Profile</h1>
          <p>Manage your personal account information.</p>
        </div>
        {!isLoading && !loadError && profile && !isEditing && (
          <button className="add-record-button profile-edit-button" type="button" onClick={startEditing}>
            <DashboardIcon name="profile" />
            <span>Edit Profile</span>
          </button>
        )}
      </header>

      {isLoading ? (
        <div className="profile-loading" role="status"><span className="spinner" />Loading profile…</div>
      ) : loadError ? (
        <div className="profile-load-error">
          <p className="form-alert" role="alert">{loadError}</p>
          <button className="record-cancel-button" type="button" onClick={() => setLoadVersion((version) => version + 1)}>Try again</button>
        </div>
      ) : profile ? (
        <>
          {formError && <p className="form-alert profile-feedback" role="alert">{formError}</p>}
          {successMessage && <p className="form-notice profile-feedback" role="status">{successMessage}</p>}
          <section className="profile-hero-card" aria-label="Profile summary">
            <span className="profile-large-avatar" aria-hidden="true">{profile.name.trim().charAt(0).toUpperCase()}</span>
            <div className="profile-hero-copy">
              <h2>{profile.name}</h2>
              <p>{profile.email}</p>
            </div>
          </section>

          <form onSubmit={handleSubmit} noValidate>
            <div className="profile-page-grid">
              <section className="profile-info-card" aria-labelledby="personal-information-title">
                <div className="profile-card-heading">
                  <span className="profile-section-icon"><DashboardIcon name="profile" /></span>
                  <div>
                    <span className="panel-kicker">YOUR DETAILS</span>
                    <h2 id="personal-information-title">Personal Information</h2>
                  </div>
                </div>
                {isEditing ? (
                  <div className="profile-edit-fields">
                    <div className="field">
                      <label htmlFor="profile-name">Full name</label>
                      <input
                        id="profile-name"
                        name="name"
                        value={form.name}
                        maxLength={255}
                        onChange={(event) => {
                          setForm((current) => ({ ...current, name: event.target.value }));
                          setFieldErrors((current) => ({ ...current, name: undefined }));
                          setFormError('');
                        }}
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={fieldErrors.name ? 'profile-name-error' : undefined}
                        required
                      />
                      {fieldErrors.name && <span className="field-error" id="profile-name-error">{fieldErrors.name}</span>}
                    </div>
                  </div>
                ) : (
                  <dl className="profile-field-list">
                    <div><dt>Full name</dt><dd>{profile.name}</dd></div>
                  </dl>
                )}
              </section>

              <section className="profile-info-card" aria-labelledby="account-information-title">
                <div className="profile-card-heading">
                  <span className="profile-section-icon"><DashboardIcon name="records" /></span>
                  <div>
                    <span className="panel-kicker">ACCOUNT</span>
                    <h2 id="account-information-title">Account Information</h2>
                  </div>
                </div>
                {isEditing ? (
                  <div className="profile-edit-fields">
                    <div className="field">
                      <label htmlFor="profile-email">Email address</label>
                      <input
                        id="profile-email"
                        name="email"
                        type="email"
                        value={form.email}
                        maxLength={255}
                        onChange={(event) => {
                          setForm((current) => ({ ...current, email: event.target.value }));
                          setFieldErrors((current) => ({ ...current, email: undefined }));
                          setFormError('');
                        }}
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'profile-email-error' : undefined}
                        required
                      />
                      {fieldErrors.email && <span className="field-error" id="profile-email-error">{fieldErrors.email}</span>}
                    </div>
                  </div>
                ) : (
                  <dl className="profile-field-list">
                    <div><dt>Email address</dt><dd>{profile.email}</dd></div>
                    <div><dt>Account status</dt><dd><span className="profile-status"><span aria-hidden="true" />Signed in</span></dd></div>
                  </dl>
                )}
              </section>

              {isEditing && (
                <div className="profile-form-actions">
                  <button className="record-cancel-button" type="button" onClick={cancelEditing} disabled={saving}>Cancel</button>
                  <button className="add-record-button" type="submit" disabled={saving} aria-busy={saving}>
                    {saving && <span className="spinner" aria-hidden="true" />}
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              )}

              <section className="profile-info-card profile-preferences-card" aria-labelledby="preferences-title">
                <div className="profile-card-heading">
                  <span className="profile-section-icon"><DashboardIcon name="goals" /></span>
                  <div>
                    <span className="panel-kicker">YOUR EXPERIENCE</span>
                    <h2 id="preferences-title">Preferences</h2>
                  </div>
                </div>
                <div className="profile-preference-row">
                  <div>
                    <strong>Color theme</strong>
                    <p>Choose how HealthSync appears on this device.</p>
                  </div>
                  <select aria-label="Color theme preference" value={theme} onChange={(event) => onThemeChange(event.target.value)}>
                    <option value="light">Light mode</option>
                    <option value="dark">Dark mode</option>
                  </select>
                </div>
                <p className="profile-preferences-note">This preference is saved on this device and is not shared with your account.</p>
              </section>
            </div>
          </form>
        </>
      ) : null}

      <p className="records-disclaimer">HealthSync provides wellness support, not medical advice.</p>
    </div>
  );
}

function Dashboard({ user, theme, logoutError, loggingOut, onLogout, onSessionExpired, onUserUpdated, onThemeChange }) {
  const [activePage, setActivePage] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState({ activities: [], goals: [], healthRecords: [], recommendations: null });
  const [dashboardDataReady, setDashboardDataReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchDashboardData() {
      try {
        const [activitiesRes, goalsRes, recordsRes, recommendationsRes] = await Promise.all([
          api.get('/activities'),
          api.get('/goals'),
          api.get('/health-records'),
          api.get('/recommendations'),
        ]);

        if (cancelled) {
          return;
        }

        setDashboardData({
          activities: Array.isArray(activitiesRes.data?.data) ? activitiesRes.data.data : [],
          goals: Array.isArray(goalsRes.data?.data) ? goalsRes.data.data : [],
          healthRecords: Array.isArray(recordsRes.data?.data) ? recordsRes.data.data : [],
          recommendations: recommendationsRes.data?.data ?? null,
        });
      } catch (error) {
        if (!cancelled && error.response?.status === 401) {
          onSessionExpired();
        }
      } finally {
        if (!cancelled) {
          setDashboardDataReady(true);
        }
      }
    }

    fetchDashboardData();
    return () => {
      cancelled = true;
    };
  }, [onSessionExpired]);

  const activeGoals = dashboardData.goals.filter((goal) => goal.is_active);
  const recentActivities = dashboardData.activities.slice(0, 3);
  const recentRecords = dashboardData.healthRecords.slice(0, 3);
  const topRecommendation = dashboardData.recommendations?.recommendations?.[0] ?? null;

  function handleNavigation(event, id) {
    if (id === 'health-records' || id === 'wellness-goals' || id === 'recommendations' || id === 'profile' || id === 'dashboard') {
      event.preventDefault();
      setActivePage(id);
      return;
    }

    if (activePage !== 'dashboard') {
      event.preventDefault();
      setActivePage('dashboard');
      window.requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView();
      });
    }
  }

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar" aria-label="Main navigation">
        <a className="brand dashboard-brand" href="/" aria-label="HealthSync home">
          <BrandMark />
          <span>Health<span className="brand-accent">Sync</span></span>
        </a>
        <p className="sidebar-label">WORKSPACE</p>
        <nav className="dashboard-nav">
          {dashboardNavigation.map(({ id, label, icon }) => (
            <a
              className={`dashboard-nav-link${activePage === id ? ' is-active' : ''}`}
              href={`#${id}`}
              key={id}
              aria-current={activePage === id ? 'page' : undefined}
              onClick={(event) => handleNavigation(event, id)}
            >
              <DashboardIcon name={icon} />
              <span>{label}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="sidebar-note-mark" aria-hidden="true">✓</span>
          <p>Your wellness space, designed around you.</p>
        </div>
      </aside>

      <main className="dashboard-main" id="dashboard">
        <header className="dashboard-topbar">
          <div className="dashboard-breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{activePage === 'health-records' ? 'Health Records' : activePage === 'wellness-goals' ? 'Wellness Goals' : activePage === 'recommendations' ? 'Wellness Recommendations' : activePage === 'profile' ? 'My Profile' : 'Dashboard'}</strong></div>
          <div className="dashboard-account">
            <span className="account-avatar" aria-hidden="true">{user.name.trim().charAt(0).toUpperCase()}</span>
            <span className="account-name">{user.name}</span>
            <button
              className="logout-button"
              type="button"
              onClick={onLogout}
              disabled={loggingOut}
              aria-busy={loggingOut}
            >
              <DashboardIcon name="logout" />
              <span>{loggingOut ? 'Signing out…' : 'Log out'}</span>
            </button>
          </div>
        </header>

        {activePage === 'health-records' ? <HealthRecordsPage onSessionExpired={onSessionExpired} /> : activePage === 'wellness-goals' ? <WellnessGoalsPage onSessionExpired={onSessionExpired} /> : activePage === 'recommendations' ? <WellnessRecommendationsPage onSessionExpired={onSessionExpired} /> : activePage === 'profile' ? <ProfilePage user={user} theme={theme} onThemeChange={onThemeChange} onUserUpdated={onUserUpdated} onSessionExpired={onSessionExpired} /> : (
        <div className="dashboard-content">
          <section className="dashboard-welcome" aria-labelledby="dashboard-title">
            <span className="eyebrow">YOUR WELLNESS, IN SYNC</span>
            <h1 id="dashboard-title">Welcome, {user.name}</h1>
            <p>Your personal wellness space is ready. Your dashboard will fill in as real health information becomes available.</p>
          </section>

          {logoutError && <p className="form-alert dashboard-alert" role="alert">{logoutError}</p>}

          <section className="summary-grid" aria-label="Wellness overview">
            <a
              className="summary-card"
              href="#health-records"
              onClick={(event) => {
                event.preventDefault();
                setActivePage('health-records');
              }}
            >
              <span className="summary-card-icon records-icon"><DashboardIcon name="records" /></span>
              <span className="summary-label">Health Records</span>
              <strong className="summary-value">{dashboardDataReady ? `${dashboardData.healthRecords.length} ${dashboardData.healthRecords.length === 1 ? 'record' : 'records'}` : 'Loading…'}</strong>
              <span className="summary-caption">Self-reported measurements</span>
            </a>
            <a
              className="summary-card"
              href="#wellness-goals"
              onClick={(event) => {
                event.preventDefault();
                setActivePage('wellness-goals');
              }}
            >
              <span className="summary-card-icon goals-icon"><DashboardIcon name="goals" /></span>
              <span className="summary-label">Wellness Goals</span>
              <strong className="summary-value">{dashboardDataReady ? `${activeGoals.length} active` : 'Loading…'}</strong>
              <span className="summary-caption">Daily and weekly targets</span>
            </a>
            <a
              className="summary-card"
              href="#recommendations"
              onClick={(event) => {
                event.preventDefault();
                setActivePage('recommendations');
              }}
            >
              <span className="summary-card-icon recommendations-icon"><DashboardIcon name="recommendations" /></span>
              <span className="summary-label">Recommendations</span>
              <strong className="summary-value">{dashboardDataReady ? (dashboardData.recommendations?.status === 'ok' ? 'Personalized' : 'General guidance') : 'Loading…'}</strong>
              <span className="summary-caption">From your saved activities</span>
            </a>
          </section>

          <div className="dashboard-sections">
            <section className="dashboard-panel activity-panel" aria-labelledby="activity-title">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">YOUR TIMELINE</span>
                  <h2 id="activity-title">Recent health activity</h2>
                </div>
                <span className="panel-status">{dashboardData.activities.length === 0 ? 'No data' : `${dashboardData.activities.length} saved`}</span>
              </div>
              {recentActivities.length === 0 ? (
                <EmptyState icon="activity" title="Nothing to show yet">
                  Your saved walks and jogs will appear here after you record one in the mobile app.
                </EmptyState>
              ) : (
                <ul className="activity-list">
                  {recentActivities.map((activity) => (
                    <li className="activity-list-item" key={activity.id}>
                      <strong>{activityTypeLabel(activity)}</strong>
                      <span>{new Date(activity.started_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                      <span>{formatDurationMinutes(activity.duration_seconds)}</span>
                      <span>{activity.distance_m >= 1000 ? `${(activity.distance_m / 1000).toFixed(2)} km` : `${Math.round(activity.distance_m)} m`}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="dashboard-panel recommendations-panel" id="recommendations" aria-labelledby="recommendations-title">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">PERSONALIZED FOR YOU</span>
                  <h2 id="recommendations-title">Wellness recommendations</h2>
                </div>
                <span className="panel-status">{dashboardData.recommendations?.status === 'ok' ? 'Personalized' : 'General'}</span>
              </div>
              {!dashboardDataReady ? (
                <p className="panel-loading">Loading…</p>
              ) : topRecommendation ? (
                <div className="recommendation-card">
                  <span className="recommendation-card-icon"><DashboardIcon name="recommendations" /></span>
                  <div className="recommendation-card-body">
                    <h3>{topRecommendation.title}</h3>
                    <p>{topRecommendation.body}</p>
                    <span className="recommendation-card-evidence">{topRecommendation.evidence}</span>
                  </div>
                </div>
              ) : (
                <EmptyState icon="recommendations" title="No recommendations yet">
                  Record a few walks or jogs and personalized suggestions will appear here.
                </EmptyState>
              )}
            </section>

            <section className="dashboard-panel detail-panel" id="health-records" aria-labelledby="records-title">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">YOUR INFORMATION</span>
                  <h2 id="records-title">Health Records</h2>
                </div>
              </div>
              {recentRecords.length === 0 ? (
                <EmptyState icon="records" title="No health records yet">
                  Add self-reported measurements like weight or blood pressure from the Health Records page.
                </EmptyState>
              ) : (
                <ul className="activity-list">
                  {recentRecords.map((record) => (
                    <li className="activity-list-item" key={record.id}>
                      <strong>{record.record_type}</strong>
                      <span>{record.record_date}</span>
                      <span>{record.notes ?? ''}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="dashboard-panel detail-panel" id="wellness-goals" aria-labelledby="goals-title">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">YOUR WELLNESS</span>
                  <h2 id="goals-title">Wellness Goals</h2>
                </div>
              </div>
              {activeGoals.length === 0 ? (
                <EmptyState icon="goals" title="No active goals">
                  Create a daily or weekly target on the Wellness Goals page and your progress will appear here.
                </EmptyState>
              ) : (
                <ul className="activity-list">
                  {activeGoals.slice(0, 3).map((goal) => {
                    const progress = computeGoalProgress(goal, dashboardData.activities);
                    return (
                      <li className="activity-list-item" key={goal.id}>
                        <strong>{goal.title?.trim() || goalTypeLabel(goal)}</strong>
                        <span>{formatDurationMinutes(progress.achievedSeconds)} / {formatDurationMinutes(goal.target_value)}</span>
                        <span>{Math.round(progress.fraction * 100)}% {goal.period === 'daily' ? 'today' : 'this week'}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="dashboard-panel profile-panel" id="profile" aria-labelledby="profile-title">
              <div className="panel-heading">
                <div>
                  <span className="panel-kicker">ACCOUNT</span>
                  <h2 id="profile-title">Profile</h2>
                </div>
              </div>
              <dl className="profile-details">
                <div><dt>Name</dt><dd>{user.name}</dd></div>
                <div><dt>Email</dt><dd>{user.email}</dd></div>
              </dl>
            </section>
          </div>

          <p className="dashboard-disclaimer">HealthSync provides wellness support, not medical advice.</p>
        </div>
        )}
      </main>
    </div>
  );
}

function App() {
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem('healthsync-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [mode, setMode] = useState('login');
  const [user, setUser] = useState(null);
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const [restoreError, setRestoreError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem('healthsync-theme', theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;

    api.get('/user')
      .then((response) => {
        if (!cancelled) {
          setUser(response.data.data);
        }
      })
      .catch((error) => {
        if (!cancelled && error.response?.status !== 401) {
          setRestoreError('We couldn’t check your session. Check your connection and try again.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsRestoringSession(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError('');

    try {
      await getCsrfCookie();
      await api.post('/logout');
      setUser(null);
    } catch (error) {
      if (error.response?.status === 401) {
        setUser(null);
      } else {
        setLogoutError('We couldn’t log you out. Check your connection and try again.');
      }
    } finally {
      setLoggingOut(false);
    }
  }

  const handleSessionExpired = useCallback(() => {
    setRestoreError('Your session has expired. Please sign in again.');
    setMode('login');
    setLogoutError('');
    setUser(null);
  }, []);

  return (
    <div className={`app-shell${user && !isRestoringSession ? ' dashboard-shell' : ''}`}>
      <ThemeButton
        theme={theme}
        onToggle={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))}
      />

      {user && !isRestoringSession ? (
        <Dashboard
          user={user}
          theme={theme}
          logoutError={logoutError}
          loggingOut={loggingOut}
          onLogout={handleLogout}
          onSessionExpired={handleSessionExpired}
          onUserUpdated={setUser}
          onThemeChange={setTheme}
        />
      ) : (
        <>
          <main className="auth-layout">
            <section className="welcome-panel" aria-label="About HealthSync">
              <a className="brand" href="/" aria-label="HealthSync home">
                <BrandMark />
                <span>Health<span className="brand-accent">Sync</span></span>
              </a>
              <div className="welcome-copy">
                <span className="welcome-kicker">A LITTLE MORE IN TUNE</span>
                <h2>Your health journey, <em>in harmony.</em></h2>
                <p>Keep track of everyday habits and make space for feeling your best.</p>
                <div className="welcome-decoration" aria-hidden="true">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="orbit orbit-three" />
                  <span className="decoration-heart">♡</span>
                  <span className="decoration-dot dot-one" />
                  <span className="decoration-dot dot-two" />
                  <span className="decoration-dot dot-three" />
                </div>
              </div>
              <div className="privacy-note">
                <span className="privacy-icon" aria-hidden="true">✓</span>
                <span>Your personal wellness space, designed around you.</span>
              </div>
            </section>

            <section className="form-panel">
              {isRestoringSession ? (
                <section className="auth-card" aria-live="polite">
                  <p className="form-notice">Checking your session…</p>
                </section>
              ) : (
                <AuthForm
                  mode={mode}
                  onModeChange={setMode}
                  onAuthenticated={setUser}
                  initialError={restoreError}
                />
              )}
            </section>
          </main>

          <footer className="app-footer">
            <span>HealthSync</span>
            <span>Wellness support, not medical advice.</span>
          </footer>
        </>
      )}
    </div>
  );
}

export default App;
