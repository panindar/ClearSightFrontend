import { useState } from 'react';
import { Database, FileUp, ArrowRight } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import './OnboardingFlow.css';

const OnboardingFlow = () => {
  const { hasCompletedOnboarding, setHasCompletedOnboarding } = useAppStore();
  const [selectedMethod, setSelectedMethod] = useState<'db' | 'file' | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [progress, setProgress] = useState(0);

  if (hasCompletedOnboarding) return null;

  const handleDbConnect = () => {
    setIsConnecting(true);
    setTimeout(() => {
      setIsConnecting(false);
      setHasCompletedOnboarding(true);
    }, 1500);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsConnecting(true);
    
    // Initialize standard Map-Reduce Browser Worker
    const worker = new Worker(new URL('../../workers/csvWorker.ts', import.meta.url), { type: 'module' });
    
    worker.onmessage = (event) => {
      const { type, progress: p, error } = event.data;
      if (type === 'chunk_uploaded') {
        setProgress(p);
      } else if (type === 'complete') {
        setIsConnecting(false);
        setHasCompletedOnboarding(true);
        worker.terminate();
      } else if (type === 'error') {
        console.error(error);
        setIsConnecting(false);
        worker.terminate();
      }
    };

    worker.postMessage({ file, chunkSize: 250 * 1024 * 1024 });
  };

  const handleDismiss = () => setHasCompletedOnboarding(true);

  return (
    <div className="onboarding-overlay" onClick={handleDismiss}>
      <div className="onboarding-modal glass-panel animate-fade-in" onClick={(e) => e.stopPropagation()} style={{ position: 'relative' }}>
        <div className="onboarding-header">
          <button 
            onClick={handleDismiss}
            style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.4rem', lineHeight: 1, padding: '4px 8px' }}
            title="Skip onboarding"
          >×</button>
          <h2>Welcome to ClearSight</h2>
          <p>Let's connect your data so you can start analyzing your business overview.</p>
        </div>

        <div className="connection-options">
          <div 
            className={`option-card glass-panel ${selectedMethod === 'db' ? 'selected' : ''}`}
            onClick={() => setSelectedMethod('db')}
          >
            <Database size={32} className="option-icon" />
            <h3>Connect Database</h3>
            <p>PostgreSQL, MySQL, Snowflake, or BigQuery</p>
          </div>
          
          <div 
            className={`option-card glass-panel ${selectedMethod === 'file' ? 'selected' : ''}`}
            onClick={() => setSelectedMethod('file')}
          >
            <FileUp size={32} className="option-icon" />
            <h3>Upload File</h3>
            <p>Import a CSV or Excel file directly</p>
          </div>
        </div>

        {selectedMethod && (
          <div className="connection-actions animate-fade-in">
            {selectedMethod === 'db' ? (
              <div className="db-form">
                <input type="text" placeholder="Database URI (e.g., postgres://...)" className="glass-input" />
              </div>
            ) : (
              <div className="file-upload-spot glass-panel">
                <input 
                  type="file" 
                  accept=".csv" 
                  id="csv-upload" 
                  style={{ display: 'none' }} 
                  onChange={handleFileUpload}
                  disabled={isConnecting}
                />
                <label htmlFor="csv-upload" style={{ cursor: isConnecting ? 'default' : 'pointer', display: 'block' }}>
                  <p>{isConnecting ? `Processing Setup: ${progress}%` : 'Click or Drag & Drop your .csv file here'}</p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Supports Terabyte-scale files via parallel processing
                  </p>
                </label>
              </div>
            )}
            
            {selectedMethod === 'db' && (
              <button 
                className="btn-primary connect-btn" 
                onClick={handleDbConnect}
                disabled={isConnecting}
              >
                {isConnecting ? 'Connecting...' : 'Connect Workspace'}
                {!isConnecting && <ArrowRight size={18} />}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default OnboardingFlow;
