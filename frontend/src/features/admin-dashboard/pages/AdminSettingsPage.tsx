import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Spinner,
} from '@shared/components';
import { ApiError } from '@shared/services/apiClient';
import { formatDateTime } from '@shared/utils';
import { adminService } from '../services';
import type { SystemSettingItem } from '../types';

export function AdminSettingsPage(): React.ReactElement {
  const [settings, setSettings] = useState<SystemSettingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(
    null,
  );
  const [editing, setEditing] = useState<{
    key: string;
    valueText: string;
    description: string;
    isNew: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const result = await adminService.listSettings();
      setSettings(result);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to load system settings.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async () => {
    if (!editing) return;
    setFeedback(null);
    if (!editing.key.trim()) {
      setFeedback({ type: 'error', message: 'Setting key is required.' });
      return;
    }

    let parsedValue: unknown;
    try {
      parsedValue = JSON.parse(editing.valueText);
    } catch {
      setFeedback({ type: 'error', message: 'Setting value must be valid JSON (e.g. true, 3, "text").' });
      return;
    }

    setSaving(true);
    try {
      await adminService.updateSetting(editing.key.trim(), {
        value: parsedValue,
        description: editing.description.trim() || undefined,
      });
      setFeedback({ type: 'success', message: `Setting "${editing.key.trim()}" saved.` });
      setEditing(null);
      await loadSettings();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to save setting.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>System Settings</h1>
          <p>Manage platform configuration values stored in PostgreSQL.</p>
        </div>
        <Button
          onClick={() =>
            setEditing({ key: '', valueText: 'true', description: '', isNew: true })
          }
        >
          Add setting
        </Button>
      </div>

      {feedback && <Alert variant={feedback.type} message={feedback.message} />}

      <Card>
        {loading ? (
          <Spinner label="Loading settings..." />
        ) : settings.length === 0 ? (
          <EmptyState
            title="No system settings configured"
            description="Run prisma seed or add a configuration key above."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Value</th>
                  <th>Description</th>
                  <th>Last Updated</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {settings.map((setting) => (
                  <tr key={setting.key}>
                    <td>
                      <strong>{setting.key}</strong>
                    </td>
                    <td>
                      <pre className="code-block" style={{ maxWidth: 260 }}>
                        {JSON.stringify(setting.value)}
                      </pre>
                    </td>
                    <td>{setting.description || '—'}</td>
                    <td>
                      {formatDateTime(setting.updatedAt)}
                      {setting.updatedBy && (
                        <div style={{ color: 'var(--muted)', fontSize: '0.76rem' }}>
                          {setting.updatedBy.fullName}
                        </div>
                      )}
                    </td>
                    <td>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setEditing({
                            key: setting.key,
                            valueText: JSON.stringify(setting.value, null, 2),
                            description: setting.description ?? '',
                            isNew: false,
                          })
                        }
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing && (
        <Modal
          title={editing.isNew ? 'Add System Setting' : `Edit ${editing.key}`}
          onClose={() => setEditing(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button disabled={saving} onClick={() => void handleSave()}>
                {saving ? 'Saving...' : 'Save setting'}
              </Button>
            </>
          }
        >
          <div className="form-stack">
            <Input
              label="Key"
              value={editing.key}
              disabled={!editing.isNew}
              placeholder="e.g. properties.requireModeration"
              onChange={(e) => setEditing({ ...editing, key: e.target.value })}
            />
            <div className="field">
              <label htmlFor="setting-value">Value (JSON)</label>
              <textarea
                id="setting-value"
                className="textarea"
                style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
                value={editing.valueText}
                onChange={(e) => setEditing({ ...editing, valueText: e.target.value })}
              />
            </div>
            <Input
              label="Description"
              value={editing.description}
              placeholder="What this setting controls"
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
