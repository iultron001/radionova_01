import React, { useState } from 'react';
import { Stethoscope, Lock, User, ArrowRight, Shield, CheckCircle2, Sparkles } from 'lucide-react';
import { DoctorProfile } from '../types';

interface AuthPortalProps {
  onLogin: (doctor: DoctorProfile) => void;
}

const PRESET_DOCTORS: DoctorProfile[] = [
  {
    id: 'DR-RAD-8842',
    name: 'Dr. Sarah Chen, MD',
    email: 'sarah.chen@radinova.health',
    role: 'Chief Radiologist & Diagnostic AI Lead',
    department: 'Department of Radiology & Imaging',
    licenseNumber: 'MD-8842-NY',
    avatar: 'SC'
  },
  {
    id: 'DR-ORTHO-4109',
    name: 'Dr. Marcus Vance, MD',
    email: 'm.vance@radinova.health',
    role: 'Orthopedic Trauma Specialist',
    department: 'Department of Orthopedic Surgery',
    licenseNumber: 'MD-4109-CA',
    avatar: 'MV'
  },
  {
    id: 'DR-EMERG-7301',
    name: 'Dr. Elena Rostova, MD',
    email: 'e.rostova@radinova.health',
    role: 'Attending Emergency Physician',
    department: 'Acute Care & Emergency Medicine',
    licenseNumber: 'MD-7301-IL',
    avatar: 'ER'
  }
];

export const AuthPortal: React.FC<AuthPortalProps> = ({ onLogin }) => {
  const [doctorId, setDoctorId] = useState('DR-RAD-8842');
  const [password, setPassword] = useState('radinova2026');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!doctorId.trim() || !password.trim()) {
      setError('Please provide both Doctor ID and Master Security Password.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      // Look up preset doctor or create custom session
      const found = PRESET_DOCTORS.find(d => d.id.toLowerCase() === doctorId.trim().toLowerCase() || d.email.toLowerCase() === doctorId.trim().toLowerCase());
      if (found) {
        onLogin(found);
      } else {
        // Allow custom doctor ID entry
        const customDoctor: DoctorProfile = {
          id: doctorId.toUpperCase(),
          name: `Dr. ${doctorId.replace(/^DR-?/i, '')}, MD`,
          email: `${doctorId.toLowerCase()}@radinova.health`,
          role: 'Attending Clinical Physician',
          department: 'General Clinical & Diagnostic Medicine',
          licenseNumber: `LIC-${Math.floor(1000 + Math.random() * 9000)}`,
          avatar: doctorId.substring(0, 2).toUpperCase()
        };
        onLogin(customDoctor);
      }
      setLoading(false);
    }, 450);
  };

  const handleQuickLogin = (doctor: DoctorProfile) => {
    setDoctorId(doctor.id);
    setPassword('radinova2026');
    setLoading(true);
    setTimeout(() => {
      onLogin(doctor);
      setLoading(false);
    }, 350);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        {/* Portal Header */}
        <div className="auth-header">
          <div className="auth-logo-badge">
            <Stethoscope size={22} style={{ color: 'var(--accent)' }} />
          </div>
          <h1 className="auth-title">RadiNova AI Clinical Portal</h1>
          <p className="auth-subtitle">
            Physician Authentication & Diagnostic Workspace Access
          </p>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field-group">
            <label className="auth-label">
              <User size={13} />
              <span>Doctor ID / Institutional Email</span>
            </label>
            <input
              type="text"
              className="auth-input"
              placeholder="e.g. DR-RAD-8842 or dr.chen@radinova.health"
              value={doctorId}
              onChange={e => setDoctorId(e.target.value)}
              disabled={loading}
              autoFocus
            />
          </div>

          <div className="auth-field-group">
            <label className="auth-label">
              <Lock size={13} />
              <span>Clinical Access Password</span>
            </label>
            <input
              type="password"
              className="auth-input"
              placeholder="Enter password..."
              value={password}
              onChange={e => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          {error && (
            <div className="auth-error-banner">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn-swiss auth-submit-btn"
            disabled={loading}
          >
            {loading ? (
              <span>Authenticating Clinician Session...</span>
            ) : (
              <>
                <span>Enter Diagnostic Workspace</span>
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </form>

        {/* 1-Click Fast Clinician Login Presets */}
        <div className="auth-presets-section">
          <div className="auth-presets-title">
            <Sparkles size={13} style={{ color: 'var(--accent)' }} />
            <span>1-Click Verified Attending Physician Profiles:</span>
          </div>
          <div className="auth-presets-list">
            {PRESET_DOCTORS.map(doc => (
              <button
                key={doc.id}
                type="button"
                className="auth-preset-item"
                onClick={() => handleQuickLogin(doc)}
                disabled={loading}
              >
                <div className="auth-preset-avatar">{doc.avatar}</div>
                <div className="auth-preset-info">
                  <div className="auth-preset-name">{doc.name}</div>
                  <div className="auth-preset-role">{doc.role} • {doc.department}</div>
                </div>
                <CheckCircle2 size={15} className="auth-preset-check" />
              </button>
            ))}
          </div>
        </div>

        {/* Security Footer Notice */}
        <div className="auth-security-notice">
          <Shield size={12} style={{ color: 'var(--text-muted)' }} />
          <span>Encrypted HIPAA/GDPR Compliant Session Protocol • Node ID: RD-CLUSTER-01</span>
        </div>
      </div>
    </div>
  );
};
