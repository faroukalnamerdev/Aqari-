import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Input } from '@shared/components';
import { ApiError } from '@shared/services/apiClient';
import { authService } from '../services';

export function ForgotPasswordPage(): React.ReactElement {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldError('Please enter a valid email address.');
      return;
    }
    setFieldError(undefined);
    setSubmitting(true);
    try {
      const result = await authService.forgotPassword({ email: email.trim() });
      setSuccessMessage(result.message);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to process request right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand" style={{ padding: 0, marginBottom: 8 }}>
          <span className="brand-mark">A</span>
          <span>Aqari AI</span>
        </div>
        <h1>Reset your password</h1>
        <p className="auth-subtitle">
          Enter your email address and we will prepare reset instructions for your account.
        </p>

        {error && <Alert variant="error" message={error} />}
        {successMessage && <Alert variant="success" message={successMessage} />}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <Input
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldError}
          />
          <Button type="submit" block disabled={submitting}>
            {submitting ? 'Submitting...' : 'Send reset instructions'}
          </Button>
        </form>

        <div className="auth-footer">
          <Link to="/auth/login">Back to sign in</Link>
          {' · '}
          <Link to="/auth/reset-password">Have a reset token?</Link>
        </div>
      </div>
    </div>
  );
}
