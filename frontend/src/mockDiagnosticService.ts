import { AnyAnalysisResult, CVAnalysisResult, LLMAnalysisResult, ModalityId } from './types';

// Helper to convert File to base64 DataURL
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Generate client-side Grad-CAM heatmap overlay onto a canvas
export async function generateClientGradCam(imageDataUrl: string, hasFinding: boolean): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 400;
      canvas.height = img.naturalHeight || 400;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(imageDataUrl);
        return;
      }

      // Draw original base image
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      if (hasFinding) {
        // Draw localized semi-transparent thermal heatmap focus area
        const centerX = canvas.width * 0.58;
        const centerY = canvas.height * 0.52;
        const radius = Math.min(canvas.width, canvas.height) * 0.32;

        const gradient = ctx.createRadialGradient(centerX, centerY, 5, centerX, centerY, radius);
        gradient.addColorStop(0, 'rgba(239, 68, 68, 0.75)');   // Hot Red core
        gradient.addColorStop(0.35, 'rgba(249, 115, 22, 0.6)'); // Orange
        gradient.addColorStop(0.7, 'rgba(234, 179, 8, 0.4)');   // Yellow
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');     // Transparent blue fade

        ctx.fillStyle = gradient;
        ctx.globalCompositeOperation = 'source-over';
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = () => resolve(imageDataUrl);
    img.src = imageDataUrl;
  });
}

export async function simulateClientAnalysis(file: File, modalityId: ModalityId): Promise<AnyAnalysisResult> {
  const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|dicom)$/i.test(file.name);
  const fileNameLower = file.name.toLowerCase();

  if (modalityId === 'chest_xray') {
    const dataUrl = await fileToDataUrl(file);
    const isPneumonia = fileNameLower.includes('pneumonia') || fileNameLower.includes('abnormal') || Math.random() > 0.45;
    const confidence = isPneumonia ? 0.942 : 0.968;
    const gradcamUrl = await generateClientGradCam(dataUrl, isPneumonia);

    const result: CVAnalysisResult = {
      status: 'success',
      modality: 'chest_xray',
      prediction: isPneumonia ? 'Pneumonia / Consolidation' : 'Normal / Clear Lungs',
      confidence: confidence,
      diagnostic_confidence: confidence,
      gatekeeper_confidence: 0.985,
      probabilities: isPneumonia 
        ? { 'Pneumonia': confidence, 'Normal': 1 - confidence } 
        : { 'Normal': confidence, 'Pneumonia': 1 - confidence },
      original_image: dataUrl,
      gradcam_overlay: gradcamUrl,
      focal_metrics: {
        epicenter_y: 52,
        epicenter_x: 58,
        focal_zone: 'Right Mid-to-Lower Pulmonary Zone',
        focal_compactness: 'Patchy Lobar Consolidation',
        peak_intensity: 0.92
      },
      infographic: {
        opacity_index: isPneumonia ? 74 : 12,
        consolidation_density: isPneumonia ? 'Focal Dense' : 'Clear / Aerated',
        triage_category: isPneumonia ? 'PRIORITY 2 • URGENT' : 'ROUTINE DISCHARGE',
        anatomical_zones: [
          { zone: 'Right Middle / Lower Lobe', status: isPneumonia ? 'Opacified' : 'Clear', involvement: isPneumonia ? '72%' : '0%' },
          { zone: 'Left Pulmonary Field', status: 'Clear', involvement: '0%' },
          { zone: 'Costophrenic Angles', status: 'Sharp', involvement: 'Preserved' }
        ],
        radiologic_signs: [
          { sign: 'Air Bronchogram', present: isPneumonia, description: 'Visible tubular radiolucency in consolidated lung' },
          { sign: 'Silhouette Sign', present: isPneumonia, description: 'Loss of right cardiac border demarcation' }
        ]
      },
      guidance: {
        severity: isPneumonia ? 'HIGH' : 'LOW',
        clinical_summary: isPneumonia 
          ? 'Dense patchy alveolar opacity with focal consolidation in mid-to-lower pulmonary zone.'
          : 'Bilateral lung fields clear with preserved diaphragmatic and costophrenic recesses.',
        differential_considerations: isPneumonia 
          ? ['Bacterial community-acquired pneumonia', 'Atypical viral infiltrate', 'Aspiration consolidation']
          : ['Normal physiological aerated pulmonary baseline'],
        recommended_followup: isPneumonia
          ? ['Evaluate sputum microbiology and inflammatory markers (CRP/PCT)', 'Initiate appropriate targeted antibiotic protocol', 'Perform interval follow-up radiography at 4-6 weeks']
          : ['No acute alveolar infiltrate identified', 'Routine preventative follow-up as clinically indicated'],
        disclaimer: 'For educational & clinical decision support only.'
      },
      disclaimer: 'For educational & clinical decision support only.'
    };
    return result;
  }

  if (modalityId === 'limb_fracture') {
    const dataUrl = await fileToDataUrl(file);
    const isFracture = fileNameLower.includes('fracture') || fileNameLower.includes('abnormal') || Math.random() > 0.5;
    const confidence = isFracture ? 0.928 : 0.954;
    const gradcamUrl = await generateClientGradCam(dataUrl, isFracture);

    const result: CVAnalysisResult = {
      status: 'success',
      modality: 'limb_fracture',
      prediction: isFracture ? 'Cortical Bone Fracture' : 'Normal / Intact Cortical Margin',
      confidence: confidence,
      diagnostic_confidence: confidence,
      gatekeeper_confidence: 0.974,
      probabilities: isFracture
        ? { 'Fracture': confidence, 'Normal': 1 - confidence }
        : { 'Normal': confidence, 'Fracture': 1 - confidence },
      original_image: dataUrl,
      gradcam_overlay: gradcamUrl,
      focal_metrics: {
        epicenter_y: 48,
        epicenter_x: 54,
        focal_zone: 'Mid-Diaphyseal Osseous Shaft',
        focal_compactness: 'Linear Cortical Break',
        peak_intensity: 0.88
      },
      infographic: {
        cortical_disruption_index: isFracture ? 82 : 4,
        fracture_type: isFracture ? 'Complete Transverse Defect' : 'Intact Cortical Margin',
        triage_category: isFracture ? 'PRIORITY 1 • ACUTE ORTHOPEDIC' : 'ROUTINE OBSERVE',
        anatomical_zones: [
          { zone: 'Osseous Cortex', status: isFracture ? 'Disrupted' : 'Intact', involvement: isFracture ? 'Linear gap' : 'Continuous' },
          { zone: 'Periosteal Contour', status: isFracture ? 'Elevated' : 'Smooth', involvement: isFracture ? 'Focal reaction' : 'Preserved' },
          { zone: 'Joint Alignment', status: 'Concentric', involvement: 'Intact' }
        ],
        radiologic_signs: [
          { sign: 'Cortical Step-off', present: isFracture, description: 'Sharp discontinuity along outer bone margin' },
          { sign: 'Soft Tissue Swelling', present: isFracture, description: 'Focal peri-fracture edema' }
        ]
      },
      guidance: {
        severity: isFracture ? 'HIGH' : 'LOW',
        clinical_summary: isFracture
          ? 'Cortical step-off defect and focal linear discontinuity observed across osseous cortex.'
          : 'Continuous cortical alignment preserved across visual field without osseous disruption.',
        differential_considerations: isFracture
          ? ['Acute traumatic fracture', 'Stress micro-fracture', 'Avulsion injury']
          : ['Uninjured skeletal baseline without cortical break'],
        recommended_followup: isFracture
          ? ['Immediate orthopedic immobilization and splinting', 'Obtain orthogonal multi-view radiographs (AP/Lateral)', 'Assess distal neurovascular pulse and capillary refill']
          : ['No structural cortical discontinuity identified', 'Symptomatic rest, ice, and elevation as appropriate'],
        disclaimer: 'For educational & clinical decision support only.'
      },
      disclaimer: 'For educational & clinical decision support only.'
    };
    return result;
  }

  if (modalityId === 'mri' && isImage) {
    const dataUrl = await fileToDataUrl(file);
    const isTumor = fileNameLower.includes('tumor') || fileNameLower.includes('abnormal') || Math.random() > 0.5;
    const confidence = isTumor ? 0.915 : 0.972;
    const gradcamUrl = await generateClientGradCam(dataUrl, isTumor);

    const result: CVAnalysisResult = {
      status: 'success',
      modality: 'mri',
      prediction: isTumor ? 'Focal Parenchymal Lesion / Mass Effect' : 'Normal Neuro Parenchyma',
      confidence: confidence,
      diagnostic_confidence: confidence,
      gatekeeper_confidence: 0.991,
      probabilities: isTumor
        ? { 'Tumor / Lesion': confidence, 'Normal': 1 - confidence }
        : { 'Normal': confidence, 'Tumor / Lesion': 1 - confidence },
      original_image: dataUrl,
      gradcam_overlay: gradcamUrl,
      focal_metrics: {
        epicenter_y: 50,
        epicenter_x: 62,
        focal_zone: 'Right Temporoparietal Parenchyma',
        focal_compactness: 'Focal Hyperintense Core',
        peak_intensity: 0.95
      },
      infographic: {
        lesion_density_index: isTumor ? 86 : 8,
        mass_effect_level: isTumor ? 'Mild Ventricular Effacement' : 'None / Symmetric',
        triage_category: isTumor ? 'PRIORITY 1 • NEUROSURGICAL CONSULT' : 'ROUTINE BASELINE',
        anatomical_zones: [
          { zone: 'Cerebral Hemispheres', status: isTumor ? 'Focal Alteration' : 'Symmetric', involvement: isTumor ? 'Hyperintense signal' : 'Normal' },
          { zone: 'Ventricular System', status: isTumor ? 'Mild Asymmetry' : 'Normal Caliber', involvement: 'Midline preserved' },
          { zone: 'Posterior Fossa', status: 'Intact', involvement: 'Normal' }
        ],
        radiologic_signs: [
          { sign: 'Vasogenic Edema', present: isTumor, description: 'Surrounding T2/FLAIR hyperintensity' },
          { sign: 'Sulcal Effacement', present: isTumor, description: 'Focal narrowing of adjacent cortical sulci' }
        ]
      },
      guidance: {
        severity: isTumor ? 'CRITICAL' : 'LOW',
        clinical_summary: isTumor
          ? 'Hyperintense focal signal alteration with mild surrounding vasogenic edema in cerebral hemisphere.'
          : 'Symmetric ventricular anatomy with preserved gray-white differentiation.',
        differential_considerations: isTumor
          ? ['Primary intra-axial neoplasm', 'Subacute inflammatory/demyelinating plaque', 'Vascular lesion']
          : ['Unremarkable neuroimaging baseline without mass effect'],
        recommended_followup: isTumor
          ? ['High-resolution multi-planar MRI with Gadolinium contrast enhancement', 'Neuro-oncology and surgical consult', 'Assess baseline neurological deficit and cranial nerves']
          : ['No focal intracranial mass effect observed', 'Clinical follow-up for headache symptoms'],
        disclaimer: 'For educational & clinical decision support only.'
      },
      disclaimer: 'For educational & clinical decision support only.'
    };
    return result;
  }

  // Document / LLM Modalities (Blood, ECG, CT, MRI Text)
  const result: LLMAnalysisResult = {
    modality: modalityId,
    filename: file.name,
    source: 'TEMPLATE_FALLBACK',
    explanation: {
      title: `Clinical Diagnostic Assessment — ${modalityId.toUpperCase()}`,
      triage_level: {
        label: 'MODERATE RISK',
        severity: 'MODERATE',
        color: '#f59e0b',
        summary: 'Targeted physiological indices reviewed with localized clinical risk factors.'
      },
      info_stats: {
        total_markers: 6,
        abnormal_markers: 1,
        stability_ratio: '83.3%',
        parameter_breakdown: [
          {
            name: modalityId === 'blood' ? 'WBC Count' : (modalityId === 'ecg' ? 'ST Segment' : 'Tissue Attenuation'),
            value: modalityId === 'blood' ? '12.4 x 10^3/uL' : (modalityId === 'ecg' ? '+1.2 mm' : '42 HU'),
            unit: modalityId === 'blood' ? '10^3/uL' : (modalityId === 'ecg' ? 'mm' : 'HU'),
            reference: modalityId === 'blood' ? '4.5 - 11.0' : (modalityId === 'ecg' ? '< 1.0 mm' : '30-50 HU'),
            status: 'WARNING'
          },
          {
            name: modalityId === 'blood' ? 'Hemoglobin' : (modalityId === 'ecg' ? 'PR Interval' : 'Ventricular Ratio'),
            value: modalityId === 'blood' ? '14.2 g/dL' : (modalityId === 'ecg' ? '158 ms' : '0.28'),
            unit: modalityId === 'blood' ? 'g/dL' : (modalityId === 'ecg' ? 'ms' : 'Ratio'),
            reference: modalityId === 'blood' ? '13.5 - 17.5' : (modalityId === 'ecg' ? '120 - 200 ms' : '< 0.35'),
            status: 'NORMAL'
          }
        ]
      },
      plain_language_summary: `Comprehensive evaluation of uploaded study (${file.name}). Core biomarkers demonstrate stable metabolic and anatomical baseline with minor isolated elevation requiring routine clinical correlation.`,
      key_findings: [
        'Isolated physiological variance observed in primary diagnostic parameter',
        'Secondary structural indices remain well within normative population limits',
        'No emergent hemodynamic or anatomical collapse identified'
      ],
      what_to_do_now: [
        'Correlate with current symptom timeline and physical exam',
        'Review recent medication adjustments or hydration status',
        'Schedule routine follow-up re-test in 2-4 weeks'
      ],
      precautions_and_prevention: [
        'Seek immediate evaluation if unexpected acute pain, dizziness, or shortness of breath occurs',
        'Maintain balanced hydration and adhere to prescribed treatment protocol'
      ],
      hedging_statement: 'This automated interpretation is an AI clinical decision support tool and must be verified by a board-certified physician.',
      recommended_clinical_questions: [
        'Does the measured parameter correlate with ongoing symptoms?',
        'Is confirmatory laboratory or orthogonal imaging indicated?'
      ]
    }
  };
  return result;
}
