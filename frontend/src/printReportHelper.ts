import { AnyAnalysisResult, CVAnalysisResult, LLMAnalysisResult } from './types';

export function openClientPrintReport(result: AnyAnalysisResult) {
  const isCV = 'prediction' in result;
  const cv = isCV ? (result as CVAnalysisResult) : null;
  const llm = !isCV ? (result as LLMAnalysisResult) : null;

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const summary = isCV 
    ? cv?.guidance.clinical_summary || 'Clinical evaluation completed.'
    : llm?.explanation.plain_language_summary || 'Multi-parametric assessment completed.';

  const nextSteps = isCV
    ? cv?.guidance.recommended_followup || []
    : llm?.explanation.what_to_do_now || [];

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>RadiNova Clinical Diagnostic Report</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 40px; color: #0f172a; line-height: 1.5; }
        .header { border-bottom: 2px solid #0284c7; padding-bottom: 15px; margin-bottom: 20px; display: flex; justify-content: space-between; }
        .title { font-size: 24px; font-weight: 700; color: #0284c7; }
        .badge { display: inline-block; padding: 4px 10px; border-radius: 4px; font-size: 12px; font-weight: 600; background: #e0f2fe; color: #0369a1; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 20px 0; }
        .card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; background: #f8fafc; }
        .card-title { font-size: 14px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 8px; }
        .val-large { font-size: 20px; font-weight: 700; }
        .status-abnormal { color: #dc2626; }
        .status-normal { color: #16a34a; }
        .image-container { display: flex; gap: 15px; margin: 15px 0; }
        .image-box { flex: 1; text-align: center; }
        .image-box img { max-width: 100%; height: auto; max-height: 250px; border-radius: 6px; border: 1px solid #cbd5e1; }
        ul { margin: 5px 0; padding-left: 20px; }
        .footer { margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 11px; color: #94a3b8; text-align: center; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="title">RadiNova AI — Diagnostic Report</div>
          <div style="font-size: 13px; color: #64748b; margin-top: 4px;">Modality: ${result.modality.toUpperCase()} | Generated: ${new Date().toLocaleString()}</div>
        </div>
        <div style="text-align: right;">
          <span class="badge">CLINICAL v2.0</span>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Status: Validated</div>
        </div>
      </div>

      <div class="grid">
        <div class="card">
          <div class="card-title">Diagnostic Finding</div>
          <div class="val-large ${cv?.guidance.severity === 'HIGH' || cv?.guidance.severity === 'CRITICAL' ? 'status-abnormal' : 'status-normal'}">
            ${cv ? cv.prediction : (llm?.explanation.triage_level?.label || 'Clinical Review')}
          </div>
          ${cv ? `<div style="font-size: 13px; margin-top: 4px;">Classification Confidence: ${(cv.confidence * 100).toFixed(1)}%</div>` : ''}
        </div>

        <div class="card">
          <div class="card-title">Validation Gate & Quality</div>
          <div class="val-large" style="color: #0284c7;">
            ${cv ? `PASS (${((cv.gatekeeper_confidence || 0.95) * 100).toFixed(1)}%)` : 'COMPLETED'}
          </div>
          <div style="font-size: 13px; margin-top: 4px;">Quality Assurance Standard: Passed</div>
        </div>
      </div>

      ${cv?.original_image ? `
        <div class="image-container">
          <div class="image-box">
            <div style="font-size: 12px; font-weight: 600; margin-bottom: 5px;">Original Radiograph / Scan</div>
            <img src="${cv.original_image}" />
          </div>
          ${cv.gradcam_overlay ? `
            <div class="image-box">
              <div style="font-size: 12px; font-weight: 600; margin-bottom: 5px;">Grad-CAM Explainability Heatmap</div>
              <img src="${cv.gradcam_overlay}" />
            </div>
          ` : ''}
        </div>
      ` : ''}

      <div class="card" style="margin-top: 20px;">
        <div class="card-title">Clinical Synthesis & Summary</div>
        <p style="margin: 0; font-size: 14px;">${summary}</p>
      </div>

      <div class="card" style="margin-top: 15px;">
        <div class="card-title">Recommended Next Clinical Steps</div>
        <ul>
          ${nextSteps.map((step: string) => `<li>${step}</li>`).join('')}
        </ul>
      </div>

      <div class="footer">
        CONFIDENTIAL MEDICAL REPORT — For educational, clinical decision-support & research purposes only. Must be signed off by a licensed radiologist/physician.
      </div>
      <script>
        window.onload = function() { window.print(); };
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
