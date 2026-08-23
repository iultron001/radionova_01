import React, { useState } from 'react';
import { ModalityId, ModalityMeta, AnyAnalysisResult, ReportRecord, DoctorProfile } from './types';
import { Header } from './components/Header';
import { TabNavigation } from './components/TabNavigation';
import { ModalitySection } from './components/ModalitySection';
import { ChatAssistant } from './components/ChatAssistant';
import { ReportHistory } from './components/ReportHistory';
import { AuthPortal } from './components/AuthPortal';
import { MessageSquare, Layers, Maximize2, Minimize2, ChevronRight } from 'lucide-react';
import { getApiUrl } from './apiConfig';
import { openClientPrintReport } from './printReportHelper';

const MODALITIES: Record<ModalityId, ModalityMeta> = {
  chest_xray: {
    id: 'chest_xray',
    name: 'Chest Radiography (X-Ray)',
    category: 'CV_MODEL',
    badge: 'PRIORITY #1 • DENSENET-121',
    accepts: 'image/jpeg,image/png,image/dicom',
    description: 'Pneumonia and consolidation detection with localized Grad-CAM explainability maps.'
  },
  limb_fracture: {
    id: 'limb_fracture',
    name: 'Limb (Bone Fracture)',
    category: 'CV_MODEL',
    badge: 'PRIORITY #2 • DENSENET-121',
    accepts: 'image/jpeg,image/png',
    description: 'Osseous disruption and cortical fracture detection with Grad-CAM focus mapping.'
  },
  mri: {
    id: 'mri',
    name: 'Brain MRI Neuroimaging',
    category: 'CV_MODEL',
    badge: 'PRIORITY #3 • DENSENET-121 NEURO',
    accepts: 'image/jpeg,image/png,image/dicom,.pdf,.txt',
    description: 'Intracranial lesion, mass effect, and focal neuro parenchymal disruption detection with Grad-CAM mapping.'
  },
  ct: {
    id: 'ct',
    name: 'Computed Tomography (CT)',
    category: 'LLM_PIPELINE',
    badge: 'CROSS-SECTIONAL TOMOGRAPHY',
    accepts: '.txt,.pdf,text/plain,application/pdf',
    description: 'Cross-sectional axial/coronal radiologic findings and density attenuation report breakdown.'
  },
  blood: {
    id: 'blood',
    name: 'Hematology & Blood Test',
    category: 'LLM_PIPELINE',
    badge: 'LABORATORY PANEL',
    accepts: '.txt,.pdf,text/plain,application/pdf',
    description: 'Complete blood count (CBC) and metabolic panel interpretation with biomarker risk ranges.'
  },
  ecg: {
    id: 'ecg',
    name: '12-Lead Electrocardiogram (ECG)',
    category: 'LLM_PIPELINE',
    badge: 'CARDIAC ELECTROPHYSIOLOGY',
    accepts: '.txt,.pdf,text/plain,application/pdf',
    description: '12-lead electrocardiogram rhythm, interval, and ST segment clinical explanation.'
  }
};

export const App: React.FC = () => {
  const [currentDoctor, setCurrentDoctor] = useState<DoctorProfile | null>(() => {
    try {
      const saved = localStorage.getItem('radinova_doctor_session');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<ModalityId>('chest_xray');
  const [results, setResults] = useState<Partial<Record<ModalityId, AnyAnalysisResult>>>({});
  const [history, setHistory] = useState<ReportRecord[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  
  // Docked sidebar vs Fullscreen mode
  const [isSidebarDocked, setIsSidebarDocked] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleLogin = (doctor: DoctorProfile) => {
    setCurrentDoctor(doctor);
    localStorage.setItem('radinova_doctor_session', JSON.stringify(doctor));
  };

  const handleLogout = () => {
    setCurrentDoctor(null);
    localStorage.removeItem('radinova_doctor_session');
  };

  const handleAnalysisComplete = (result: AnyAnalysisResult) => {
    setResults(prev => ({
      ...prev,
      [activeTab]: result
    }));

    const record: ReportRecord = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      modality: MODALITIES[activeTab].name,
      predictionOrSummary: 'prediction' in result ? result.prediction : result.explanation.title,
      confidenceOrTriage: 'confidence' in result ? `${(result.confidence * 100).toFixed(1)}%` : (result.explanation.triage_level?.label || 'REVIEWED'),
      data: result
    };
    setHistory(prev => [record, ...prev]);
  };

  const handleDownloadPdf = async (resultData: AnyAnalysisResult) => {
    try {
      const response = await fetch(getApiUrl('/report'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resultData)
      });
      if (!response.ok) throw new Error('PDF Generation failed');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `RadiNova_${resultData.modality}_Report_${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.warn('Backend PDF endpoint unavailable, using browser printable report format:', err);
      openClientPrintReport(resultData);
    }
  };

  const activeResult = results[activeTab] || null;
  const currentMeta = MODALITIES[activeTab];

  if (!currentDoctor) {
    return <AuthPortal onLogin={handleLogin} />;
  }

  return (
    <div className="app-container">
      {/* Top Header */}
      <Header
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenAssistant={() => setIsChatOpen(true)}
        reportCount={history.length}
        doctor={currentDoctor}
        onLogout={handleLogout}
      />

      {/* Toolbar Strip: Modality Quick Switcher & Fullscreen Mode Toggle */}
      <div className="toolbar-strip">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button 
            className="toolbar-switch-btn"
            onClick={() => setIsDrawerOpen(true)}
          >
            <Layers size={16} style={{ color: 'var(--accent)' }} />
            <span>Switch Suite: <strong>{currentMeta.name}</strong></span>
            <ChevronRight size={14} />
          </button>

          <button 
            className={`toolbar-mode-btn ${!isSidebarDocked ? 'active' : ''}`}
            onClick={() => setIsSidebarDocked(!isSidebarDocked)}
          >
            {isSidebarDocked ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
            <span>{isSidebarDocked ? "Fullscreen View" : "Show Sidebar"}</span>
          </button>
        </div>

        <span style={{ fontSize: '13.5px', color: 'var(--text-muted)', fontWeight: 650 }}>
          Active Suite: <strong style={{ color: 'var(--text-primary)' }}>{currentMeta.name}</strong>
        </span>
      </div>

      {/* Main Workspace Layout */}
      <div className={`app-main-layout ${!isSidebarDocked ? 'layout-fullscreen' : ''}`}>
        {/* Left Side: Docked Modality Sidebar (Shown when not in fullscreen mode) */}
        {isSidebarDocked && (
          <aside className="app-sidebar">
            <TabNavigation
              activeTab={activeTab}
              onSelectTab={(tab) => setActiveTab(tab)}
            />
          </aside>
        )}

        {/* Diagnostic Workspace */}
        <main className="app-workspace" key={activeTab}>
          <ModalitySection
            meta={currentMeta}
            activeResult={activeResult}
            onAnalysisComplete={handleAnalysisComplete}
            onDownloadPdf={handleDownloadPdf}
          />
        </main>
      </div>

      {/* Slide-in Drawer when clicking Switch Modality */}
      {isDrawerOpen && (
        <div className="drawer-backdrop" onClick={() => setIsDrawerOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <TabNavigation
              activeTab={activeTab}
              onSelectTab={(tab) => {
                setActiveTab(tab);
                setIsDrawerOpen(false);
              }}
              isDrawer={true}
              onCloseDrawer={() => setIsDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="disclaimer-quiet-strip">
        <span>RadiNova AI Multi-Modal Clinical Intelligence • Attending: {currentDoctor.name}</span>
        <span>Version 2.0 • Institutional Diagnostic Node</span>
      </footer>

      {/* Floating Assistant Trigger */}
      {!isChatOpen && (
        <button
          className="chat-floating-trigger"
          onClick={() => setIsChatOpen(true)}
        >
          <MessageSquare size={16} />
          <span>AI Clinical Assistant</span>
        </button>
      )}

      {/* Chat Panel */}
      <ChatAssistant
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        activeContext={activeResult}
      />

      {/* History Drawer */}
      <ReportHistory
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onDownloadPdf={(rec) => handleDownloadPdf(rec.data)}
        onClearHistory={() => setHistory([])}
      />
    </div>
  );
};
