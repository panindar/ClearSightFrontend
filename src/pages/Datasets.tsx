import { useState, useEffect, useRef } from 'react';
import { 
  Trash2, UploadCloud, BarChart2, Database, X, 
  Server, Shield, Globe, Activity, HardDrive, 
  CheckCircle2
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

interface DBConnection {
  id: string;
  name: string;
  db_type: string;
  host: string;
  port: number;
  database: string;
  user: string;
}

interface TableIndicatorProps {
  id: string;
}

function TableIndicator({ id }: TableIndicatorProps) {
  const [tables, setTables] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`http://localhost:3000/api/connections/${id}/tables`)
      .then(res => res.json())
      .then(data => {
        if (data.status === 'success') {
          setTables(data.tables || []);
        }
      })
      .catch(err => console.error("Error fetching tables:", err))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Discovering Assets...</div>;
  if (tables.length === 0) return <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No tables discovered</div>;

  return (
    <>
      {tables.map(t => (
        <span key={t} style={{ fontSize: '0.7rem', color: '#a5a1f2', background: 'rgba(165, 161, 242, 0.1)', padding: '2px 8px', borderRadius: '4px', border: '1px solid rgba(165, 161, 242, 0.2)' }}>
          {t}
        </span>
      ))}
    </>
  );
}

export default function Datasets() {
  const { triggerAIQuery } = useAppStore();
  const [processedFiles, setProcessedFiles] = useState<Record<string, number>>({});
  const [dbConnections, setDbConnections] = useState<DBConnection[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New Connection Form State
  const [newConn, setNewConn] = useState({
    name: '',
    db_type: 'postgres',
    host: '',
    port: '5432',
    database: '',
    user: '',
    password: ''
  });

  // Poll backend for uploaded datasets and connections
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resFiles, resConns] = await Promise.all([
          fetch('http://localhost:3000/api/results'),
          fetch('http://localhost:3000/api/connections')
        ]);
        const dataFiles = await resFiles.json();
        const dataConns = await resConns.json();
        setProcessedFiles(dataFiles.results || {});
        setDbConnections(dataConns.connections || []);
      } catch (err) {
        console.error("Error fetching data:", err);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleDelete = async (filename: string) => {
    setIsDeleting(true);
    try {
      await fetch(`http://localhost:3000/api/datasets/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
      });
      setProcessedFiles(prev => {
        const next = { ...prev };
        delete next[filename];
        return next;
      });
    } catch (error) {
      console.error("Failed to delete dataset:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteConn = async (id: string) => {
    try {
      await fetch(`http://localhost:3000/api/connections/${id}`, { method: 'DELETE' });
      setDbConnections(prev => prev.filter(c => c.id !== id));
    } catch (error) {
      console.error("Failed to delete connection:", error);
    }
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:3000/api/connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newConn,
          port: parseInt(newConn.port)
        })
      });
      if (res.ok) {
        setShowConnectModal(false);
        setNewConn({ name: '', db_type: 'postgres', host: '', port: '5432', database: '', user: '', password: '' });
      }
    } catch (error) {
      console.error("Connection failed:", error);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    const worker = new Worker(new URL('../workers/csvWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event) => {
      const { type } = event.data;
      if (type === 'complete' || type === 'error') {
        setIsUploading(false);
        worker.terminate();
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    worker.postMessage({ file, chunkSize: 5 * 1024 * 1024 });
  };

  const fileEntries = Object.entries(processedFiles);

  return (
    <div className="dashboard-page animate-fade-in" style={{ padding: '40px' }}>
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, background: 'linear-gradient(135deg, #fff 0%, #a5a1f2 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '8px' }}>
            Data Warehousing
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Manage your live sources and local datasets in one unified hub.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '16px' }}>
          <button 
            className="btn-glass-primary" 
            onClick={() => setShowConnectModal(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 24px', borderRadius: '14px', fontWeight: 600, fontSize: '1rem', cursor: 'pointer', border: '1px solid rgba(136, 132, 216, 0.4)', background: 'rgba(136, 132, 216, 0.1)', color: '#a5a1f2', transition: 'all 0.3s' }}
          >
            <Database size={20} />
            Connect Live DB
          </button>
          
          <input 
            type="file" 
            accept=".csv" 
            ref={fileInputRef}
            style={{ display: 'none' }} 
            onChange={handleFileUpload}
          />
          <button 
            className="btn-premium" 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 24px', borderRadius: '14px', fontWeight: 600, fontSize: '1rem', cursor: 'pointer', border: 'none', background: 'linear-gradient(135deg, #8884d8 0%, #7169df 100%)', color: 'white', boxShadow: '0 10px 20px rgba(136, 132, 216, 0.2)', transition: 'all 0.3s' }}
          >
            {isUploading ? <Activity className="animate-spin" size={20} /> : <UploadCloud size={20} />}
            {isUploading ? 'Indexing...' : 'Upload CSV'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
        
        {/* ── Live Data Warehouses ─────────────────────────────────────────── */}
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
            <div>
              <h2 style={{ fontSize: '1.4rem', color: 'white', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(130, 202, 157, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Globe size={18} color="#82ca9d" />
                </div>
                Live Production Warehouses
              </h2>
            </div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '4px 12px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.1)' }}>
              {dbConnections.length} Active Node{dbConnections.length !== 1 ? 's' : ''}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '24px' }}>
            {dbConnections.length === 0 ? (
               <div className="empty-state-dashed" style={{ gridColumn: '1 / -1', padding: '60px', textAlign: 'center', backdropFilter: 'blur(10px)', background: 'rgba(255,255,255,0.01)', borderRadius: '24px', border: '2px dashed rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                  <div style={{ padding: '16px', borderRadius: '50%', background: 'rgba(255,255,255,0.02)' }}>
                    <Server size={32} color="rgba(255,255,255,0.2)" />
                  </div>
                  <div>
                    <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px' }}>No External Warehouses Linked</h3>
                    <p style={{ color: 'var(--text-muted)', maxWidth: '400px', lineHeight: 1.5 }}>Connect your production PostgreSQL, MySQL, or DuckDB instances to enable cross-source AI insights.</p>
                  </div>
                  <button onClick={() => setShowConnectModal(true)} style={{ marginTop: '12px', background: 'none', border: '1px solid rgba(136, 132, 216, 0.3)', color: '#a5a1f2', padding: '8px 20px', borderRadius: '10px', cursor: 'pointer' }}>+ Link Your First Warehouse</button>
               </div>
            ) : (
              dbConnections.map(conn => (
                <div key={conn.id} className="premium-card" style={{ padding: '24px', borderRadius: '20px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', position: 'relative', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.1)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                      <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: conn.db_type === 'postgres' ? 'rgba(51, 103, 145, 0.2)' : 'rgba(136, 132, 216, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Database size={24} color={conn.db_type === 'postgres' ? '#336791' : '#8884d8'} />
                      </div>
                      <div>
                        <h3 style={{ color: 'white', marginBottom: '4px', fontSize: '1.2rem' }}>{conn.name}</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{conn.host}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => handleDeleteConn(conn.id)}
                      className="delete-hover-btn"
                      style={{ background: 'rgba(239, 68, 68, 0.05)', border: 'none', padding: '8px', borderRadius: '10px', color: '#ef4444', cursor: 'pointer', transition: 'all 0.2s' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                       <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: '#82ca9d', background: 'rgba(130, 202, 157, 0.1)', padding: '4px 10px', borderRadius: '6px' }}>
                         <div className="pulse" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#82ca9d' }} />
                         ONLINE
                       </div>
                       <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '4px 10px', borderRadius: '6px', textTransform: 'uppercase', fontWeight: 600 }}>
                         {conn.db_type}
                       </div>
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      DB: <span style={{ color: 'white' }}>{conn.database}</span>
                    </div>
                  </div>

                  {/* Discovered Tables Section */}
                  <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 600, textTransform: 'uppercase' }}>
                      Discovered Assets
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      <TableIndicator id={conn.id} />
                    </div>
                  </div>

                  {/* Aesthetic Corner Decor */}
                  <div style={{ position: 'absolute', bottom: '-20px', right: '-20px', width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(136, 132, 216, 0.05)', filter: 'blur(20px)' }} />
                </div>
              ))
            )}
          </div>
        </section>

        {/* ── CSV Document Cache ────────────────────────────────────────────── */}
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
            <div>
              <h2 style={{ fontSize: '1.4rem', color: 'white', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255, 198, 88, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <HardDrive size={18} color="#ffc658" />
                </div>
                In-Memory CSV Cache
              </h2>
            </div>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '4px 12px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.1)' }}>
              {fileEntries.length} Local Files indexed
            </div>
          </div>

          <div className="premium-table-container" style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden', backdropFilter: 'blur(10px)' }}>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
                   <th style={{ padding: '20px 24px' }}>Source Name</th>
                   <th style={{ padding: '20px 24px' }}>Aura Status</th>
                   <th style={{ padding: '20px 24px' }}>Vectorized Rows</th>
                   <th style={{ padding: '20px 24px', textAlign: 'right' }}>Management</th>
                </tr>
              </thead>
              <tbody>
                {fileEntries.length === 0 ? (
                  <tr>
                     <td colSpan={4} style={{ padding: '80px 24px', textAlign: 'center' }}>
                        <div style={{ color: 'rgba(255,255,255,0.2)', marginBottom: '16px' }}><UploadCloud size={40} /></div>
                        <p style={{ color: 'var(--text-muted)' }}>The local cache is currently empty.</p>
                     </td>
                  </tr>
                ) : (
                  fileEntries.map(([filename, rows]) => (
                    <tr key={filename} className="premium-table-row" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'all 0.2s' }}>
                       <td style={{ padding: '20px 24px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8884d8' }} />
                            <span style={{ color: 'white', fontWeight: 500, fontSize: '1rem', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={filename}>{filename}</span>
                          </div>
                       </td>
                       <td style={{ padding: '20px 24px' }}>
                          <span style={{ color: '#82ca9d', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', background: 'rgba(130, 202, 157, 0.05)', padding: '4px 12px', borderRadius: '20px', width: 'fit-content' }}>
                             <CheckCircle2 size={14} /> Ready for Queries
                          </span>
                       </td>
                       <td style={{ padding: '20px 24px' }}>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.95rem', fontFamily: 'monospace' }}>{rows.toLocaleString()} Units</span>
                       </td>
                       <td style={{ padding: '20px 24px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                            <button 
                               onClick={() => triggerAIQuery(`SUMMARIZE uploaded_csv`, filename)}
                               style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', cursor: 'pointer', padding: '8px 16px', borderRadius: '10px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s' }}
                               className="table-action-btn"
                            >
                               <BarChart2 size={16} color="#8884d8" /> Analyze
                            </button>
                            <button 
                               onClick={() => handleDelete(filename)}
                               disabled={isDeleting}
                               style={{ background: 'rgba(239, 68, 68, 0.1)', border: 'none', color: '#ff6b6b', cursor: isDeleting ? 'wait' : 'pointer', padding: '10px', borderRadius: '10px', transition: 'all 0.2s' }}
                               className="table-delete-btn"
                            >
                               <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ── Connect Database Modal (Beautiful Version) ────────────────────── */}
      {showConnectModal && (
        <div className="modal-overlay animate-fadeIn" onClick={() => setShowConnectModal(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
          <div className="glass-panel animate-slideUp" onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: '600px', padding: '40px', borderRadius: '32px', border: '1px solid rgba(255,255,255,0.15)', background: 'linear-gradient(180deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)', boxShadow: '0 40px 100px rgba(0,0,0,0.8)', position: 'relative' }}>
            
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
              <div>
                <h2 style={{ color: 'white', fontSize: '1.8rem', fontWeight: 700, marginBottom: '8px' }}>Link Data Source</h2>
                <p style={{ color: 'var(--text-muted)' }}>Map your external production pipeline to ClearSight Intelligence.</p>
              </div>
              <button 
                onClick={() => setShowConnectModal(false)} 
                style={{ background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', cursor: 'pointer', padding: '8px', borderRadius: '12px' }}
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleConnectSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              {/* Connection Type Selection */}
              <div style={{ display: 'flex', gap: '12px', background: 'rgba(255,255,255,0.03)', padding: '6px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
                {[
                  { id: 'postgres', name: 'PostgreSQL', icon: Globe },
                  { id: 'mysql', name: 'MySQL', icon: Activity },
                  { id: 'duckdb', name: 'DuckDB', icon: HardDrive }
                ].map(type => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setNewConn({...newConn, db_type: type.id, port: type.id === 'postgres' ? '5432' : '3306'})}
                    style={{ 
                      flex: 1, padding: '12px', borderRadius: '12px', cursor: 'pointer', border: 'none',
                      background: newConn.db_type === type.id ? 'rgba(136, 132, 216, 0.2)' : 'none',
                      color: newConn.db_type === type.id ? '#a5a1f2' : 'var(--text-muted)',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                      transition: 'all 0.2s', fontWeight: newConn.db_type === type.id ? 600 : 400
                    }}
                  >
                    <type.icon size={20} />
                    <span style={{ fontSize: '0.8rem' }}>{type.name}</span>
                  </button>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div className="input-group">
                  <label className="premium-label">Connection Alias</label>
                  <input className="premium-input" required placeholder="My Production DB" value={newConn.name} onChange={e => setNewConn({...newConn, name: e.target.value})} />
                </div>
                <div className="input-group">
                  <label className="premium-label">{newConn.db_type === 'duckdb' ? 'Local Path' : 'Server Host'}</label>
                  <input className="premium-input" required placeholder={newConn.db_type === 'duckdb' ? '/path/to/db.sqlite' : 'localhost'} value={newConn.host} onChange={e => setNewConn({...newConn, host: e.target.value})} />
                </div>
              </div>

              {newConn.db_type !== 'duckdb' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div className="input-group">
                      <label className="premium-label">Database Name</label>
                      <input className="premium-input" required placeholder="public" value={newConn.database} onChange={e => setNewConn({...newConn, database: e.target.value})} />
                    </div>
                    <div className="input-group">
                      <label className="premium-label">Port</label>
                      <input className="premium-input" required value={newConn.port} onChange={e => setNewConn({...newConn, port: e.target.value})} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                    <div className="input-group">
                      <label className="premium-label">Username</label>
                      <input className="premium-input" required placeholder="admin" value={newConn.user} onChange={e => setNewConn({...newConn, user: e.target.value})} />
                    </div>
                    <div className="input-group">
                      <label className="premium-label">Internal Password</label>
                      <input className="premium-input" type="password" required value={newConn.password} onChange={e => setNewConn({...newConn, password: e.target.value})} />
                    </div>
                  </div>
                </>
              )}

              <div style={{ marginTop: '12px', display: 'flex', gap: '16px' }}>
                 <button 
                  type="submit" 
                  className="btn-premium-action" 
                  style={{ flex: 2, padding: '16px', borderRadius: '16px', border: 'none', background: 'linear-gradient(135deg, #8884d8 0%, #7169df 100%)', color: 'white', fontWeight: 700, fontSize: '1.1rem', cursor: 'pointer', boxShadow: '0 15px 30px rgba(113, 105, 223, 0.3)' }}
                 >
                   Establish Secure Tunnel
                 </button>
                 <button 
                  type="button"
                  onClick={() => setShowConnectModal(false)}
                  style={{ flex: 1, padding: '16px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', background: 'none', color: 'var(--text-muted)', fontWeight: 600, cursor: 'pointer' }}
                 >
                   Cancel
                 </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'rgba(130, 202, 157, 0.6)', fontSize: '0.8rem', justifyContent: 'center' }}>
                <Shield size={14} /> End-to-End Encryption Enabled
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Global Premium Styles ───────────────────────────────────────── */}
      <style dangerouslySetInnerHTML={{ __html: `
        .dashboard-page { background: radial-gradient(circle at top right, rgba(136, 132, 216, 0.05), transparent 600px); }
        
        .pulse { animation: pulse-animation 2s infinite; }
        @keyframes pulse-animation {
          0% { box-shadow: 0 0 0 0px rgba(130, 202, 157, 0.4); }
          100% { box-shadow: 0 0 0 10px rgba(130, 202, 157, 0); }
        }

        .premium-card:hover { border-color: rgba(136, 132, 216, 0.4) !important; background: rgba(255,255,255,0.05) !important; transform: translateY(-4px); }
        .premium-card { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }

        .premium-table-row:hover { background: rgba(255,255,255,0.04) !important; }
        .premium-table-row { border-bottom: 1px solid rgba(255,255,255,0.05); }

        .table-action-btn:hover { background: rgba(255,255,255,0.1) !important; color: white !important; }
        .table-delete-btn:hover { background: rgba(239, 68, 68, 0.2) !important; }

        .premium-label { display: block; color: var(--text-muted); fontSize: 0.8rem; marginBottom: 8px; fontWeight: 600; textTransform: uppercase; letterSpacing: 0.5px; }
        .premium-input { 
          width: 100%; background: rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.1); 
          color: white; padding: 14px 18px; borderRadius: 14px; outline: none; transition: all 0.2s;
          fontSize: 1rem;
        }
        .premium-input:focus { border-color: #8884d8; background: rgba(0,0,0,0.3); box-shadow: 0 0 0 4px rgba(136, 132, 216, 0.1); }

        .animate-fadeIn { animation: fadeIn 0.3s ease-out; }
        .animate-slideUp { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .animate-spin { animation: spin 2s linear infinite; }
      `}} />
    </div>
  );
}
