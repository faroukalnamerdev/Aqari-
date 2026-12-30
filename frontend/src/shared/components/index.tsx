import React from 'react';
import type { PaginationMeta } from '@shared/types';

interface CommonProps {
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function Card({ children, className = '', style, title }: CommonProps & { title?: string }): React.ReactElement {
  return (
    <section className={`card ${className}`} style={style}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

export function Alert({
  children,
  type = 'info',
  variant,
  message,
  errors,
}: CommonProps & {
  type?: 'error' | 'success' | 'warning' | 'info';
  variant?: 'error' | 'success' | 'warning' | 'info';
  message?: string;
  errors?: string[];
}): React.ReactElement {
  const resolvedType = variant ?? type;
  return (
    <div className={`alert alert-${resolvedType}`} role={resolvedType === 'error' ? 'alert' : 'status'}>
      {message ?? children}
      {errors && errors.length > 0 && (
        <ul>{errors.map((item) => <li key={item}>{item}</li>)}</ul>
      )}
    </div>
  );
}

export function Badge({
  children,
  tone = 'neutral',
}: CommonProps & { tone?: 'success' | 'warning' | 'danger' | 'neutral' | 'info' }): React.ReactElement {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Button({
  children,
  variant = 'primary',
  type = 'button',
  disabled,
  onClick,
  className = '',
  size,
}: CommonProps & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  size?: 'sm' | 'md';
}): React.ReactElement {
  return (
    <button
      type={type}
      className={`button button-${variant} ${size === 'sm' ? 'button-sm' : ''} ${className}`}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function Input({
  label,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }): React.ReactElement {
  return (
    <label className="field">
      {label && <span>{label}</span>}
      <input className="input" {...props} />
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export function Select({
  label,
  error,
  options,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
  options?: { value: string; label: React.ReactNode }[];
}): React.ReactElement {
  return (
    <label className="field">
      {label && <span>{label}</span>}
      <select className="select" {...props}>
        {options?.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }): React.ReactElement {
  return (
    <span className="spinner-wrap" role="status" aria-label={label}>
      <span className="spinner" aria-hidden="true" />
      {label && <span className="spinner-label">{label}</span>}
    </span>
  );
}

export function EmptyState({
  children,
  title,
  description,
}: CommonProps & { title?: string; description?: string }): React.ReactElement {
  return (
    <div className="empty-state">
      {title && <strong>{title}</strong>}
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}

export function Pagination({
  meta,
  page,
  totalPages,
  onPageChange,
}: {
  meta?: PaginationMeta;
  page?: number;
  totalPages?: number;
  onPageChange: (page: number) => void;
}): React.ReactElement {
  const resolvedPage = meta?.page ?? page ?? 1;
  const resolvedTotalPages = meta?.totalPages ?? totalPages ?? 1;
  return (
    <nav className="pagination" aria-label="Pagination">
      <Button variant="secondary" disabled={resolvedPage <= 1} onClick={() => onPageChange(resolvedPage - 1)}>Previous</Button>
      <span>Page {resolvedPage} of {Math.max(1, resolvedTotalPages)}</span>
      <Button variant="secondary" disabled={resolvedPage >= resolvedTotalPages} onClick={() => onPageChange(resolvedPage + 1)}>Next</Button>
    </nav>
  );
}

export function Modal({
  open = true,
  title,
  children,
  onClose,
  footer,
}: CommonProps & { open?: boolean; title: string; onClose: () => void; footer?: React.ReactNode }): React.ReactElement | null {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <div className="modal-header"><h3>{title}</h3><button type="button" onClick={onClose} aria-label="Close">x</button></div>
        <div>{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
