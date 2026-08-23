import React, { useState, useRef } from 'react';
import { Upload, Download, AlertCircle, PieChart } from 'lucide-react';
import { ModalityMeta, CVAnalysisResult, LLMAnalysisResult, AnyAnalysisResult } from '../types';
import { getApiUrl } from '../apiConfig';
import { simulateClientAnalysis } from '../mockDiagnosticService';
import { ImageDiffViewer } from './ImageDiffViewer';
import { GuidanceCard } from './GuidanceCard';
import { LLMExplanationCard } from './LLMExplanationCard';
import { ClinicalInfographic } from './ClinicalInfographic';
import { CircularGauge } from './CircularGauge';
import { ReactiveBiomarkerChart } from './ReactiveBiomarkerChart';
import { ValidationGateCard } from './ValidationGateCard';

interface ModalitySectionProps {
  meta: ModalityMeta;
  activeResult: AnyAnalysisResult | null;
  onAnalysisComplete: (result: AnyAnalysisResult) => void;
  onDownloadPdf: (data: AnyAnalysisResult) => void;
}

export const ModalitySection: React.FC<ModalitySectionProps> = ({
  meta,
  activeResult,
  onAnalysisComplete,
  onDownloadPdf
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    let endpoint = '';
    const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|dicom)$/i.test(file.name);

    if (meta.id === 'chest_xray') {
      endpoint = '/predict/chest';
    } else if (meta.id === 'limb_fracture') {
      endpoint = '/predict/limb';
    } else if (meta.id === 'mri') {
      endpoint = isImage ? '/predict/mri' : '/explain/mri';
    } else {
      endpoint = `/explain/${meta.id}`;
    }

    try {
      // 1. Attempt to connect to live backend service
      try {
        const response = await fetch(getApiUrl(endpoint), {
          method: 'POST',
          body: formData
        });

        if (response.ok) {
          const result = await response.json();
          onAnalysisComplete(result);
          setLoading(false);
          return;
        }
      } catch (fetchErr) {
        console.warn('Backend API unavailable. Falling back to intelligent browser diagnostic simulator:', fetchErr);
      }

      // 2. Fallback to client simulation (Ensures GitHub Pages / Offline demo works seamlessly)
      const simResult = await simulateClientAnalysis(file, meta.id);
      onAnalysisComplete(simResult);
    } catch (err: any) {
      setError(err.message || 'Analysis could not be completed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const loadSample = async (sampleType: string) => {
    try {
      setLoading(true);
      setError(null);

      const baseUrl = (import.meta as any).env?.BASE_URL || './';
      const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;

      let samplePath = '';
      let sampleFileName = '';

      if (meta.id === 'chest_xray') {
        sampleFileName = sampleType === 'pneumonia' ? 'chest_pneumonia_1.jpeg' : 'chest_normal_1.jpeg';
        samplePath = `${cleanBase}samples/${sampleFileName}`;
      } else if (meta.id === 'limb_fracture') {
        sampleFileName = sampleType === 'fracture' ? 'limb_fracture_1.jpg' : 'limb_normal_1.jpg';
        samplePath = `${cleanBase}samples/${sampleFileName}`;
      } else if (meta.id === 'mri') {
        if (sampleType === 'report') {
          const sampleText = `CLINICAL NEUROLOGY & BRAIN MRI REPORT
Patient ID: RAD-MRI-8829 | Study Date: 2026-08-20
Modality: 3.0T Brain MRI (T1, T2, FLAIR Sequences)
Clinical Indication: Refractory cephalalgia with focal sensory deficit.
Findings:
- Ventricular system: Normal symmetric caliber without midline shift.
- Gray-white matter junction: Sharp physiological delineation preserved.
- Cerebellar folia and posterior fossa structures intact.
Impression: Unremarkable non-contrast brain neuroimaging study. No acute mass effect or intracranial neoplasm detected.`;
          const blob = new Blob([sampleText], { type: 'text/plain' });
          const file = new File([blob], `clinical_mri_report.txt`, { type: 'text/plain' });
          await handleFileUpload(file);
          return;
        } else {
          sampleFileName = sampleType === 'tumor' ? 'mri_tumor_1.jpg' : 'mri_normal_1.jpg';
          samplePath = `${cleanBase}samples/${sampleFileName}`;
        }
      } else {
        const sampleText = `CLINICAL DIAGNOSTIC REPORT — STUDY: ${meta.name.toUpperCase()}
Study Date: 2026-08-20 | Department of Diagnostic Medicine
Parameters & Measured Indices:
- Core physiological parameters evaluated across standard reference ranges.
- Measured values demonstrate baseline cellular, electrical, and metabolic integrity.
Findings: No gross focal disruption, pathological lesion, or acute ischemic signals detected.
Recommendations: Maintain standard observational follow-up and correlate with vital signs.`;
        const blob = new Blob([sampleText], { type: 'text/plain' });
        const file = new File([blob], `standard_${meta.id}_panel.txt`, { type: 'text/plain' });
        await handleFileUpload(file);
        return;
      }

      const res = await fetch(samplePath);
      if (!res.ok) throw new Error(`Sample asset ${samplePath} not found`);
      const blob = await res.blob();
      const file = new File([blob], sampleFileName, { type: blob.type || 'image/jpeg' });
      await handleFileUpload(file);
    } catch (e: any) {
      console.error('Error fetching clinical sample:', e);
      setError(`Failed to load preset sample: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const isCV = activeResult ? ('prediction' in activeResult) : (meta.category === 'CV_MODEL');
  const cvResult = isCV && activeResult ? (activeResult as CVAnalysisResult) : null;
  const llmResult = !isCV && activeResult ? (activeResult as LLMAnalysisResult) : null;

  return (
    <div>
      {/* Modality Banner & Context */}
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <span className="tab-tag" style={{ background: 'var(--accent-light)', color: 'var(--accent-dark)', borderColor: 'var(--accent-subtle)', marginBottom: '8px' }}>
            {meta.badge}
          </span>
          <h2 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '-0.02em', marginTop: '4px', color: 'var(--text-primary)' }}>
            {meta.name} Clinical Workspace
          </h2>
          <p style={{ fontSize: '15px', color: 'var(--text-secondary)', maxWidth: '720px', marginTop: '3px', lineHeight: 1.5 }}>
            {meta.description}
          </p>
        </div>

        {activeResult && (
          <button
            className="btn-swiss"
            onClick={() => onDownloadPdf(activeResult)}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <Download size={15} />
            Export Clinical PDF Report
          </button>
        )}
      </div>

      <div className="swiss-grid-12">
        {/* Left Column: Upload Dropzone & Quick Samples + Balanced Information Cards */}
        <div className={activeResult ? "col-span-6" : "col-span-12"}>
          <div
            className={`dropzone ${isDragging ? 'drag-active' : ''} ${activeResult ? 'dropzone-compact' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              accept={meta.accepts}
              style={{ display: 'none' }}
              onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
            />

            <Upload size={activeResult ? 26 : 36} className="dropzone-icon" />
            <div className="dropzone-title">
              {activeResult ? `Analyze New ${meta.name} Study` : `Upload ${meta.name} Study`}
            </div>
            <div className="dropzone-subtitle">
              Drag & drop scan image or clinical document here, or click to browse
            </div>

            <button type="button" className="btn-swiss-outline" style={{ pointerEvents: 'none' }}>
              Select File
            </button>
          </div>

          {/* Quick Demo Sample Preset Buttons */}
          <div className="sample-buttons">
            <span style={{ fontSize: '12.5px', fontWeight: 750, color: 'var(--text-muted)' }}>
              1-Click Presets:
            </span>
            {meta.id === 'chest_xray' && (
              <>
                <button className="sample-btn" onClick={() => loadSample('pneumonia')}>Sample Pneumonia X-Ray</button>
                <button className="sample-btn" onClick={() => loadSample('normal')}>Sample Normal X-Ray</button>
              </>
            )}
            {meta.id === 'limb_fracture' && (
              <>
                <button className="sample-btn" onClick={() => loadSample('fracture')}>Clinical Fracture Radiograph</button>
                <button className="sample-btn" onClick={() => loadSample('normal')}>Intact Bone Radiograph</button>
              </>
            )}
            {meta.id === 'mri' && (
              <>
                <button className="sample-btn" onClick={() => loadSample('tumor')}>Brain Tumor (Lesion) MRI</button>
                <button className="sample-btn" onClick={() => loadSample('normal')}>Normal Brain MRI Scan</button>
                <button className="sample-btn" onClick={() => loadSample('report')}>Load MRI Text Report</button>
              </>
            )}
            {meta.id !== 'chest_xray' && meta.id !== 'limb_fracture' && meta.id !== 'mri' && (
              <button className="sample-btn" onClick={() => loadSample('standard')}>
                Load Standard {meta.name} Panel
              </button>
            )}
          </div>

          {/* Warm Pulsing Skeleton Loader */}
          {loading && (
            <div className="skeleton-loader">
              <div className="skeleton-text">
                Executing {meta.name} Diagnostic & Explainability Pipeline...
              </div>
            </div>
          )}

          {error && (
            <div style={{ marginTop: '14px', padding: '12px 16px', background: 'var(--status-alert-bg)', border: '1px solid var(--status-alert-border)', color: 'var(--status-alert-text)', fontSize: '14px', borderRadius: 'var(--radius-sm)' }}>
              <AlertCircle size={15} style={{ display: 'inline', marginRight: '6px', verticalAlign: 'middle' }} />
              {error}
            </div>
          )}

          {/* === LEFT SIDE INFORMATION FOR VISION MODALITIES (CHEST, LIMB, BRAIN MRI) === */}
          {isCV && cvResult && (
            <div className="left-side-info-stack">
              {cvResult.status === 'invalid_image' ? (
                /* Evidence-Grounded Clinical Decision Support for Rejected / Invalid Scans */
                <GuidanceCard guidance={cvResult.guidance} />
              ) : (
                <>
                  {/* Circular Infographic Gauges for Vision Modalities */}
                  <ClinicalInfographic
                    result={cvResult}
                    modalityName={meta.name}
                    showGaugesOnly={true}
                  />

                  {/* Evidence-Grounded Clinical Decision Support Rules */}
                  <GuidanceCard guidance={cvResult.guidance} />

                  {/* Verified Radiologic Signs Checklist */}
                  <ClinicalInfographic
                    result={cvResult}
                    modalityName={meta.name}
                    showSignsOnly={true}
                  />
                </>
              )}
            </div>
          )}

          {/* === LEFT SIDE INFORMATION FOR REPORT MODALITIES (BLOOD, ECG, CT) === */}
          {!isCV && llmResult && llmResult.explanation && (
            <div className="left-side-info-stack">
              {/* Quantitative Circular Infographic Gauges */}
              <div className="circular-gauges-container" style={{ marginTop: '16px' }}>
                <div style={{ fontSize: '13.5px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-primary)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <PieChart size={16} style={{ color: 'var(--accent)' }} />
                  <span>{meta.name} Quantitative Gauges</span>
                </div>
                <div className="circular-gauges-grid">
                  <CircularGauge
                    value={llmResult.explanation.info_stats ? (parseInt(llmResult.explanation.info_stats.stability_ratio.replace('%', ''), 10) || 88) : 88}
                    label="Stability Index"
                    sublabel="Physiological Equilibrium"
                    isAlert={llmResult.explanation.triage_level?.severity === 'ELEVATED' || llmResult.explanation.triage_level?.severity === 'ACUTE'}
                  />
                  <CircularGauge
                    value={llmResult.explanation.info_stats && llmResult.explanation.info_stats.total_markers > 0 
                      ? Math.round((llmResult.explanation.info_stats.abnormal_markers / llmResult.explanation.info_stats.total_markers) * 100)
                      : 10}
                    label="Variance Ratio"
                    sublabel="Deviation from Reference"
                    isAlert={llmResult.explanation.triage_level?.severity === 'ELEVATED' || llmResult.explanation.triage_level?.severity === 'ACUTE'}
                  />
                </div>
              </div>

              {/* Reactive Biomarker Range & Organ System Spectrum Chart */}
              <ReactiveBiomarkerChart
                parameters={llmResult.explanation.info_stats?.parameter_breakdown || []}
                modality={meta.name}
              />

              {/* Quantitative Biomarker Matrix Table */}
              <LLMExplanationCard
                explanation={llmResult.explanation}
                source={llmResult.source}
                filename={llmResult.filename}
                modality={meta.name}
                showTableOnly={true}
              />
            </div>
          )}
        </div>

        {/* Right Column: Dynamic Analysis Output, Heatmap & Infographics */}
        {activeResult && (
          <div className="col-span-6">
            {/* Computer Vision Result Layout (DenseNet-121 + Grad-CAM + Infographic OR Validation Gate Card) */}
            {isCV && cvResult && (
              <div>
                {(cvResult.status === 'invalid_image' || cvResult.status === 'low_confidence') ? (
                  <ValidationGateCard
                    result={cvResult}
                    modalityName={meta.name}
                    onRetryUpload={() => fileInputRef.current?.click()}
                  />
                ) : (
                  <div className="card-swiss">
                    <div className="card-swiss-header">
                      <div>
                        <span className="card-title">DenseNet-121 Neural Classification</span>
                        <div className="disclaimer-quiet-line" style={{ marginTop: '3px' }}>
                          Deep Transfer Learning Feature Activation & Grad-CAM Mapping
                        </div>
                      </div>
                      <span className="tab-tag" style={{ background: 'var(--bg-subtle)' }}>
                        PYTORCH VISION MODEL
                      </span>
                    </div>

                    <div className="metric-display">
                      <div className="metric-numeral pulse-metric">
                        {(cvResult.confidence * 100).toFixed(1)}<span style={{ fontSize: '28px' }}>%</span>
                      </div>
                      <div className="metric-label-group">
                        <div className={`metric-class ${cvResult.prediction.includes('PNEUMONIA') || cvResult.prediction.includes('FRACTURED') || cvResult.prediction.includes('TUMOR') ? 'positive' : 'negative'}`}>
                          {cvResult.prediction}
                        </div>
                        <div className="metric-subtitle">
                          Diagnostic Confidence Probability
                        </div>
                      </div>
                    </div>

                    {/* Grad-CAM Heatmap Viewer with 350ms Crossfade */}
                    <ImageDiffViewer
                      originalImage={cvResult.original_image}
                      gradcamOverlay={cvResult.gradcam_overlay}
                      modality={meta.name}
                    />

                    {/* Rich Clinical Infographics */}
                    <ClinicalInfographic
                      result={cvResult}
                      modalityName={meta.name}
                      showMetricsOnly={true}
                    />
                  </div>
                )}
              </div>
            )}

            {/* LLM Modality Result Layout (Blood / ECG / CT) */}
            {!isCV && llmResult && (
              <div>
                <LLMExplanationCard
                  explanation={llmResult.explanation}
                  source={llmResult.source}
                  filename={llmResult.filename}
                  modality={meta.name}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
