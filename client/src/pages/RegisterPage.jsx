import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import StatusAlert from '../components/StatusAlert';

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && !successMessage) {
    return <Navigate to="/dashboard" replace />;
  }

  const validate = () => {
    const errors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.name = 'Please enter your full name.';
    } else if (trimmedName.length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }

    if (!trimmedEmail) {
      errors.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter an email address in the format you@example.com.';
    }

    if (!password) {
      errors.password = 'Please enter a password.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setSuccessMessage('Account created! Redirecting to your dashboard...');
      setTimeout(() => {
        navigate('/dashboard');
      }, 600);
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to create account.'));
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="register-heading">
        <div className="auth-header">
          <BrandLogo size={40} />
          <div>
            <h1 id="register-heading" className="auth-title">
              Create your Sweety account
            </h1>
            <p className="auth-subtitle">
              Start logging your daily blood glucose readings securely.
            </p>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <StatusAlert variant="error" message={serverError} />
          <StatusAlert variant="success" message={successMessage} />

          <div className="field-group">
            <label htmlFor="register-name" className="field-label">
              Full name <span aria-hidden="true">*</span>
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              value={name}
              className={`field-input ${fieldErrors.name ? 'is-invalid' : ''}`}
              aria-invalid={fieldErrors.name ? 'true' : 'false'}
              aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
              onChange={(e) => {
                setName(e.target.value);
                setFieldErrors((prev) => ({ ...prev, name: '' }));
              }}
              required
            />
            {fieldErrors.name && (
              <span id="register-name-error" className="field-error">
                {fieldErrors.name}
              </span>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="register-email" className="field-label">
              Email address <span aria-hidden="true">*</span>
            </label>
            <span id="register-email-hint" className="field-hint">
              Format: you@example.com
            </span>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              className={`field-input ${fieldErrors.email ? 'is-invalid' : ''}`}
              aria-invalid={fieldErrors.email ? 'true' : 'false'}
              aria-describedby={
                fieldErrors.email
                  ? 'register-email-hint register-email-error'
                  : 'register-email-hint'
              }
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldErrors((prev) => ({ ...prev, email: '' }));
              }}
              required
            />
            {fieldErrors.email && (
              <span id="register-email-error" className="field-error">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="register-password" className="field-label">
              Password <span aria-hidden="true">*</span>
            </label>
            <span id="register-password-hint" className="field-hint">
              Must be at least 8 characters long.
            </span>
            <div className="password-wrapper">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                value={password}
                className={`field-input ${fieldErrors.password ? 'is-invalid' : ''}`}
                aria-invalid={fieldErrors.password ? 'true' : 'false'}
                aria-describedby={
                  fieldErrors.password
                    ? 'register-password-hint register-password-error'
                    : 'register-password-hint'
                }
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                required
              />
              <button
                type="button"
                className="password-toggle"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {fieldErrors.password && (
              <span id="register-password-error" className="field-error">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </section>
    </main>
  );
}
