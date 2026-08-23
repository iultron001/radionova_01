import React, { useState, useEffect } from 'react';
import { X, Server, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { getApiBaseUrl, setApiBaseUrl } from '../apiConfig';

interface ServerConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ServerConfigModal: React.FC<ServerConfigModalProps> = ({ isOpen, onClose }) => {
  const [apiUrl, setApiUrlState] = useState('');
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<'connected' | 'disconnected' | 'checking' | null>(null);
  const [statusDetail, setStatusDetail] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      const current = getApiBaseUrl();
      setApiUrlState(current);
      checkConnection(current);
    }
  }, [isOpen]);

  const checkConnection = async (targetUrl?: string) => {
    setChecking(true);
    setStatus('checking');
    setStatusDetail('Checking backend health...');

    const base = targetUrl !== undefined ? targetUrl : apiUrl;
    const testUrl = base ? `${base.replace(/\/$/, '')}/health` : '/health';

    try {
      const res = await fetch(testUrl, { method: 'GET' });
      if (res.ok) {
        const data = await res.json();
        setStatus('connected');
        setStatusDetail(`Connected to ${data.service || 'RadiNova Backend'} (PyTorch DenseNet-121 Active)`);
      } else {
        setStatus('disconnected');
        setStatusDetail(`Server returned status code: ${res.status}`);
      }
    } catch (e: any) {
      setStatus('disconnected');
      setStatusDetail('Backend unreachable. Browser Diagnostic Simulator is active.');
    } finally {
      setChecking(false);
    }
  };

  const handleSave = () => {
    setApiBaseUrl(apiUrl);
    checkConnection(apiUrl);
  };

  const handleResetDefault = () => {
    setApiUrlState('');
    setApiBaseUrl('');
    checkConnection('');
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-container" onClick={e => e.stopPropagation()} style={{ maxWidth: '520px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Server size={18} color="var(--accent-primary)" />
            <h2 className="modal-title">Backend API & Server Connection</h2>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Status Indicator */}
          <div style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: status === 'connected' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(234, 179, 8, 0.1)',
            border: `1px solid ${status === 'connected' ? 'rgba(34, 197, 94, 0.3)' : 'rgba(234, 179, 8, 0.3)'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            {status === 'connected' ? (
              <CheckCircle2 size={20} color="#16a34a" />
            ) : status === 'checking' ? (
              <RefreshCw size={20} className="spinning" color="#d97706" />
            ) : (
              <AlertCircle size={20} color="#d97706" />
            )}
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: '13px', color: status === 'connected' ? '#16a34a' : '#d97706' }}>
                {status === 'connected' ? 'Live PyTorch Server Connected' : 'Browser Diagnostic Simulation Mode'}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                {statusDetail}
              </div>
            </div>
            <button 
              className="btn-swiss-outline" 
              onClick={() => checkConnection()} 
              disabled={checking}
              style={{ padding: '4px 8px', fontSize: '11px' }}
            >
              Test
            </button>
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
              Custom Backend API Base URL
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                placeholder="e.g. http://localhost:8000 or https://your-backend.onrender.com"
                value={apiUrl}
                onChange={e => setApiUrlState(e.target.value)}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-input)',
                  color: 'var(--text-primary)',
                  fontSize: '13px'
                }}
              />
              <button className="btn-swiss" onClick={handleSave} style={{ whiteSpace: 'nowrap' }}>
                Save
              </button>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
              Leave blank for default relative endpoints (or localhost proxy). When deployed on GitHub Pages, enter your cloud server or ngrok URL.
            </p>
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button className="btn-swiss-outline" onClick={handleResetDefault} style={{ fontSize: '12px' }}>
              Reset to Default
            </button>
            <button className="btn-swiss" onClick={onClose} style={{ fontSize: '12px' }}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
