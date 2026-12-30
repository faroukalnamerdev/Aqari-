import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@app/providers/AuthContext';
import { Alert, Button, Input, Select } from '@shared/components';
import { ROLE_HOME_ROUTES, ROLE_LABELS } from '@shared/constants';
import { ApiError } from '@shared/services/apiClient';
import { PUBLIC_REGISTRATION_ROLES, type Role } from '@shared/types';

type RegisterableRole = Exclude<Role, 'ADMIN'>;

export function RegisterPage(): React.ReactElement {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<RegisterableRole>('BUYER');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[] | undefined>();
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (password !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!PUBLIC_REGISTRATION_ROLES.includes(role)) {
      next.role = 'Please select a valid account type.';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setErrorDetails(undefined);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        role,
        password,
      });
      navigate(ROLE_HOME_ROUTES[user.role], { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setErrorDetails(err.errors);
      } else {
        setError('Unable to create account. Please try again.');
      }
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
        <h1>Create your account</h1>
        <p className="auth-subtitle">Join Aqari AI as a buyer, owner, broker, or developer.</p>

        {error && <Alert variant="error" message={error} errors={errorDetails} />}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <Input
            label="Full name"
            name="fullName"
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={fieldErrors.fullName}
          />
          <Input
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
          />
          <Input
            label="Phone (optional)"
            type="tel"
            name="phone"
            placeholder="+966 5X XXX XXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Select
            label="Account role"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as RegisterableRole)}
            options={PUBLIC_REGISTRATION_ROLES.map((r) => ({
              value: r,
              label: ROLE_LABELS[r],
            }))}
            error={fieldErrors.role}
          />
          <Input
            label="Password"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
          />
          <Input
            label="Confirm password"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
          />

          <Button type="submit" block disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create account'}
          </Button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/auth/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
