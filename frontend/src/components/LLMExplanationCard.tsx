import React from 'react';
import { LLMExplanationContent, ReportParameterItem } from '../types';
import { 
  FileText, Activity, AlertTriangle, ShieldCheck, 
  HelpCircle, AlertCircle, Clock, Zap
} from 'lucide-react';

interface LLMExplanationCardProps {
  explanation: LLMExplanationContent;
  source: string;
  filename: string;
  modality: string;
  showTableOnly?: boolean;
}

export const LLMExplanationCard: React.FC<LLMExplanationCardProps> = ({
  explanation,
  source,
  filename,
  modality,
  showTableOnly = false
}) => {
  const stats = explanation.info_stats;
  const triage = explanation.triage_level;
  const shortTerm = explanation.short_term_problems || [];
  const longTerm = explanation.long_term_problems || [];
  const whatToDo = explanation.what_to_do_now || [];
  const precautions = explanation.precautions_and_prevention || [];

  const isAlert = triage?.severity === 'ELEVATED' || triage?.severity === 'ACUTE';

  // Table only mode (for Left Column)
  if (showTableOnly) {
    if (!stats || !stats.parameter_breakdown || stats.parameter_breakdown.length === 0) return null;
    return (
      <div className="report-stats-box" style={{ marginTop: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <div style={{ fontSize: '11px', fontWeight: 750, textTransform: 'uppercase', color: 'var(--text-primary)' }}>
            Quantitative Biomarker Reference Matrix
          </div>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
            {stats.total_markers - stats.abnormal_markers} Normal / {stats.abnormal_markers} Flagged
          </div>
        </div>
        <div className="parameter-table-wrapper">
          <table className="parameter-table">
            <thead>
              <tr>
                <th>Biomarker / Measured Index</th>
                <th>Observed</th>
                <th>Reference</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.parameter_breakdown.map((param: ReportParameterItem, idx: number) => (
                <tr key={idx}>
                  <td style={{ fontWeight: 650 }}>{param.name}</td>
                  <td><strong>{param.value}</strong> {param.unit}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{param.reference}</td>
                  <td>
                    <span className={`status-pill ${param.status === 'NORMAL' ? 'normal' : 'alert'}`}>
                      {param.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Right Column Content (Narrative, Risks, Action Plan, Precautions)
  return (
    <div className="card-swiss">
      {/* Header & Triage Badge */}
      <div className="card-swiss-header">
        <div>
          <span className="card-title">{explanation.title || `${modality} Comprehensive Evaluation`}</span>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Study Record: {filename} • {new Date().toLocaleDateString()}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {triage && (
            <div className={`triage-badge ${isAlert ? 'triage-alert' : 'triage-normal'}`}>
              <Activity size={12} className="pulse-icon" />
              <span>{triage.label}</span>
            </div>
          )}
          <span className="tab-tag" style={{ background: 'var(--bg-subtle)' }}>
            {source === 'GEMINI_LLM' ? 'GEMINI FLASH 2.5' : 'CLINICAL PARSER'}
          </span>
        </div>
      </div>

      {/* Plain Language Interpretation */}
      <div style={{ marginBottom: '18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
          <FileText size={15} style={{ color: 'var(--accent)' }} />
          <span style={{ fontSize: '11.5px', fontWeight: 750, textTransform: 'uppercase', color: 'var(--text-primary)' }}>
            Clinical Synthesis & Interpretation
          </span>
        </div>
        <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.55, background: 'var(--bg-card-warm)', padding: '14px 16px', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-sm)' }}>
          {explanation.plain_language_summary}
        </p>
      </div>

      {/* Short-Term vs Long-Term Risk Analysis */}
      {(shortTerm.length > 0 || longTerm.length > 0) && (
        <div className="risk-grid">
          {shortTerm.length > 0 && (
            <div className="risk-card short-term">
              <div className="risk-card-header">
                <Clock size={14} style={{ color: 'var(--accent)' }} />
                <span>Short-Term Complications (24–72h)</span>
              </div>
              <ul className="risk-list">
                {shortTerm.map((risk: string, idx: number) => (
                  <li key={idx}>{risk}</li>
                ))}
              </ul>
            </div>
          )}

          {longTerm.length > 0 && (
            <div className="risk-card long-term">
              <div className="risk-card-header">
                <AlertTriangle size={14} style={{ color: 'var(--text-primary)' }} />
                <span>Long-Term & Longitudinal Risks</span>
              </div>
              <ul className="risk-list">
                {longTerm.map((risk: string, idx: number) => (
                  <li key={idx}>{risk}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* What To Do Now (Immediate Action Plan) */}
      {whatToDo.length > 0 && (
        <div className="action-plan-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <Zap size={15} style={{ color: 'var(--accent)' }} />
            <span style={{ fontSize: '11.5px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-primary)', letterSpacing: '0.03em' }}>
              Immediate Clinical Action Plan ("What to do now")
            </span>
          </div>
          <ol className="action-step-list">
            {whatToDo.map((step: string, idx: number) => (
              <li key={idx}>
                <span className="step-number">{idx + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Precautions & Prevention Guidelines */}
      {precautions.length > 0 && (
        <div className="prevention-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <ShieldCheck size={15} style={{ color: 'var(--status-positive-border)' }} />
            <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--status-positive-text)', letterSpacing: '0.03em' }}>
              Clinical Precautions & Preventative Protocols
            </span>
          </div>
          <ul className="prevention-list">
            {precautions.map((item: string, idx: number) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Suggested Follow-Up Questions */}
      {explanation.recommended_clinical_questions && explanation.recommended_clinical_questions.length > 0 && (
        <div style={{ marginTop: '14px', background: 'var(--bg-card-warm)', padding: '12px 16px', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-sm)' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 750, textTransform: 'uppercase', marginBottom: '6px', color: 'var(--text-secondary)' }}>
            Suggested Diagnostic Follow-Up Questions
          </div>
          <ul style={{ listStyle: 'none' }}>
            {explanation.recommended_clinical_questions.map((q: string, i: number) => (
              <li key={i} style={{ fontSize: '11.5px', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                <HelpCircle size={12} style={{ color: 'var(--accent)' }} />
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Hedging Statement */}
      {explanation.hedging_statement && (
        <div style={{ marginTop: '14px', padding: '10px 14px', background: 'var(--status-alert-bg)', border: '1px solid var(--status-alert-border)', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: 'var(--status-alert-text)', lineHeight: 1.45 }}>
          <AlertCircle size={12} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
          <strong>Clinical Note:</strong> {explanation.hedging_statement}
        </div>
      )}
    </div>
  );
};
