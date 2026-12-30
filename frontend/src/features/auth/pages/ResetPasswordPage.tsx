import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, Input } from '@shared/components';
import { ApiError } from '@shared/services/apiClient';
import { authService } from '../services';

export function ResetPasswordPage(): React.ReactElement {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);
    const next: Record<string, string> = {};
    if (token.trim().length < 16) {
      next.token = 'Please enter a valid reset token.';
    }
    if (newPassword.length < 8) {
      next.newPassword = 'New password must be at least 8 characters.';
    }
    if (newPassword !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setFieldErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const result = await authService.resetPassword({ token: token.trim(), newPassword });
      setSuccessMessage(result.message);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to reset password. Please check your token and try again.',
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
        <h1>Set a new password</h1>
        <p className="auth-subtitle">Use the reset token issued for your account.</p>

        {error && <Alert variant="error" message={error} />}
        {successMessage && <Alert variant="success" message={successMessage} />}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <Input
            label="Reset token"
            name="token"
            placeholder="Paste reset token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            error={fieldErrors.token}
          />
          <Input
            label="New password"
            type="password"
            name="newPassword"
            placeholder="At least 8 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            error={fieldErrors.newPassword}
          />
          <Input
            label="Confirm new password"
            type="password"
            name="confirmPassword"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
          />
          <Button type="submit" block disabled={submitting}>
            {submitting ? 'Updating...' : 'Reset password'}
          </Button>
        </form>

        <div className="auth-footer">
          <Link to="/auth/login">Back to sign in</Link>
        </div>
      </div>
    </div>
  );
}
