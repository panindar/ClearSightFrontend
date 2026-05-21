import { useState, useEffect } from 'react';
import { 
  Database, 
  Columns, 
  Play, 
  FileText, 
  Printer, 
  AlertTriangle, 
  DatabaseBackup, 
  ChevronDown, 
  ChevronRight, 
  Table as TableIcon, 
  HelpCircle,
  RefreshCw,
  Zap,
  Bookmark,
  X,
  Sparkles,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
} from 'recharts';
import { useAppStore } from '../store/useAppStore';
import './Explorer.css';

interface ColumnInfo {
  name: string;
  data_type: string;
}

interface TableSchema {
  name: string;
  columns: ColumnInfo[];
}

interface DatabaseSchema {
  name: string;
  tables: TableSchema[];
  is_online: boolean;
  error: string | null;
}

interface SchemaResponse {
  status: string;
  databases: DatabaseSchema[];
}

const Explorer = () => {
  const [schema, setSchema] = useState<DatabaseSchema[]>([]);
  const [loading, setLoading] = useState(false);
  const [sql, setSql] = useState('SELECT * FROM uploaded_csv LIMIT 10;');
  const [results, setResults] = useState<any[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [executing, setExecuting] = useState(false);
  const [expandedDbs, setExpandedDbs] = useState<Record<string, boolean>>({});
  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table');
  const [chartType] = useState<'bar' | 'line' | 'area' | 'pie' | 'density'>('bar');
  const [chartLayout] = useState<'horizontal' | 'vertical'>('vertical');
  const [isPrintingLocal, setIsPrintingLocal] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [aiExplanation, setAiExplanation] = useState('');
  
  // Semantic Intelligence State
  const [showSemanticModal, setShowSemanticModal] = useState(false);
  const [selectedCol, setSelectedCol] = useState<{table: string, col: string} | null>(null);
  const [semanticDef, setSemanticDef] = useState('');
  const [semanticLogic, setSemanticLogic] = useState('');
  const [savingSemantic, setSavingSemantic] = useState(false);
  
  // Executive Dashboard State
  const [strategicSummary, setStrategicSummary] = useState<any>(null);
  const [showStrategicPulse, setShowStrategicPulse] = useState(true);
  const { addSavedChart, excludeOutliers, setExcludeOutliers } = useAppStore();

  const handleSaveToLibrary = () => {
    if (results.length === 0) return;
    const typeMap: Record<string, 'BarChart' | 'LineChart' | 'AreaChart' | 'PieChart' | 'AreaChart'> = {
      'bar': 'BarChart',
      'line': 'LineChart',
      'area': 'AreaChart',
      'pie': 'PieChart',
      'density': 'AreaChart'
    };
    addSavedChart({
      name: `Analysis: ${new Date().toLocaleTimeString()}`,
      type: typeMap[chartType] || 'BarChart',
      query: sql,
      data: results,
      description: ''
    });
    alert('Chart saved to library!');
  };

  const fetchSchema = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:3000/api/schema');
      const data: SchemaResponse = await res.json();
      if (data.status === 'success') {
        setSchema(data.databases);
        if (data.databases.length > 0) {
          setExpandedDbs({ [data.databases[0].name]: true });
          // If no custom SQL yet, set to the first table of the first DB
          if (sql === 'SELECT * FROM uploaded_csv LIMIT 10;' && data.databases[0].tables.length > 0) {
            setSql(`SELECT * FROM "${data.databases[0].tables[0].name}" LIMIT 10;`);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch schema', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchema();
  }, []);

  const appendSql = (snippet: string) => {
    if (sql.toLowerCase().includes('where')) {
      setSql(prev => prev + ' AND ' + snippet);
    } else {
      setSql(prev => prev + ' WHERE ' + snippet);
    }
  };

  const handleAnnotate = (table: string, col: string) => {
    setSelectedCol({ table, col });
    setShowSemanticModal(true);
  };

  const saveSemantic = async () => {
    if (!selectedCol) return;
    setSavingSemantic(true);
    try {
      const resp = await fetch(`http://localhost:3000/api/semantic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          definitions: [{
            table_name: selectedCol.table,
            column_name: selectedCol.col,
            definition: semanticDef,
            business_logic: semanticLogic || null
          }]
        })
      });
      if (resp.ok) {
        setShowSemanticModal(false);
        setSemanticDef('');
        setSemanticLogic('');
      }
    } catch (err) {
      console.error("Semantic save failed", err);
    } finally {
      setSavingSemantic(false);
    }
  };

  const executeQuery = async () => {
    setExecuting(true);
    setError(null);
    setWarnings([]);
    try {
      const resp = await fetch('http://localhost:3000/api-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sql }) // Using AI endpoint for strategic summary detection
      });
      const data = await resp.json();
      setSql(data.sql);
      setAiExplanation(data.explanation || '');
      setStrategicSummary(data.strategic_summary);
      if (data.strategic_summary) setShowStrategicPulse(true);
      
      const execRes = await fetch('http://localhost:3000/api/query-db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: data.sql })
      });
      const execData = await execRes.json();
      
      if (execData.status === 'success') {
        setResults(execData.data || []);
        setWarnings(execData.warnings || []);
      } else {
        setError(execData.message || 'Query execution failed');
      }
    } catch (err) {
      setError('Connection error: Failed to reach backend');
    } finally {
      setExecuting(false);
    }
  };

  const downloadCSV = () => {
    if (results.length === 0) return;
    const headers = Object.keys(results[0]);
    const csvContent = [
      headers.join(','),
      ...results.map(row => headers.map(h => {
        const val = row[h];
        if (val === null || val === undefined) return '';
        const str = val.toString().replace(/"/g, '""');
        return str.includes(',') ? `"${str}"` : str;
      }).join(','))
    ].join('\n');
    const blob = new Blob(["\ufeff", csvContent], { type: 'application/octet-stream' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clearsight_export_${new Date().getTime()}.csv`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }, 5000);
  };

  const printResults = () => {
    const originalTitle = document.title;
    document.title = `ClearSight_Report_${new Date().toISOString().split('T')[0]}`;
    setIsPrintingLocal(true);
    
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        setIsPrintingLocal(false);
        document.title = originalTitle;
      }, 500);
    }, 150);
  };

  const toggleDb = (dbName: string) => {
    setExpandedDbs(prev => ({ ...prev, [dbName]: !prev[dbName] }));
  };

  const toggleTable = (dbName: string, tableName: string) => {
    const key = `${dbName}.${tableName}`;
    setExpandedTables(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const renderTable = () => (
    <div className="table-wrapper scrollbar-custom">
      <table className="results-table">
        <thead>
          <tr>
            {results.length > 0 && Object.keys(results[0]).map(key => (
              <th key={key}>{key}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {results.map((row, i) => (
            <tr key={i}>
              {Object.values(row).map((val: any, j) => (
                <td key={j}>{val?.toString() || 'NULL'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderChart = () => (
    <div className="chart-wrapper scrollbar-custom">
      <div className="explorer-chart-container animate-fade-in">
        <div className="chart-overview-panel">
          {(() => {
            const keys = Object.keys(results[0]);
            const numKeys = keys.filter(k => typeof results[0][k] === 'number');
            const yKey = numKeys[0] || keys[1] || keys[0];
            const values = results.map(r => Number(r[yKey])).filter(v => !isNaN(v));
            if (values.length === 0) return null;
            const sum = values.reduce((a, b) => a + b, 0);
            const avg = sum / values.length;
            const min = Math.min(...values);
            const max = Math.max(...values);
            return (
              <div className="metrics-grid">
                <div className="metric-card">
                  <span className="metric-label">Total Volume</span>
                  <span className="metric-value">{sum.toLocaleString()}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Average</span>
                  <span className="metric-value">{avg.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Range (Min - Max)</span>
                  <span className="metric-value">{min.toLocaleString()} - {max.toLocaleString()}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Data Points</span>
                  <span className="metric-value">{results.length}</span>
                </div>
              </div>
            );
          })()}
        </div>

        <div className="recharts-main-container">
          <ResponsiveContainer width="100%" height={500}>
            {(() => {
              const keys = Object.keys(results[0]);
              const numKeys = keys.filter(k => {
                const v = results[0][k];
                return typeof v === 'number' || (!isNaN(Number(v)) && v !== '' && v !== null);
              });
              const strKeys = keys.filter(k => typeof results[0][k] === 'string' && !numKeys.includes(k));
              const xKey = strKeys[0] || keys[0];
              const yKey = numKeys[0] || keys[1] || keys[0];

              let processedResults = results.map((r: any) => {
                const nr: any = { ...r };
                numKeys.forEach(k => { nr[k] = Number(r[k]); });
                return nr;
              });

              if (chartType === 'bar') {
                return (
                  <BarChart data={processedResults} margin={{ top: 20, right: 30, left: 20, bottom: 60 }} layout={chartLayout}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey={xKey} tick={{fill: 'var(--chart-text)', fontSize: 10}} angle={-45} textAnchor="end" height={60} />
                    <YAxis tick={{fill: 'var(--chart-text)', fontSize: 10}} />
                    <Tooltip contentStyle={{backgroundColor: 'var(--surface)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px'}} />
                    <Bar dataKey={yKey} fill="#6366f1" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                );
              } else if (chartType === 'line') {
                return (
                  <LineChart data={processedResults} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey={xKey} tick={{fill: 'var(--chart-text)', fontSize: 10}} />
                    <YAxis tick={{fill: 'var(--chart-text)', fontSize: 10}} />
                    <Tooltip contentStyle={{backgroundColor: 'var(--surface)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px'}} />
                    <Line type="monotone" dataKey={yKey} stroke="#6366f1" strokeWidth={2} dot={{fill: '#6366f1', r: 4}} isAnimationActive={false} />
                  </LineChart>
                );
              }
              return null;
            })()}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );

  const renderResultsArea = () => (
    <div className="explorer-results-area">
      {warnings.length > 0 && (
        <div className="warning-banner">
          <DatabaseBackup size={16} />
          <div className="warning-list">
            {warnings.map((w, i) => <div key={i}>{w}</div>)}
          </div>
        </div>
      )}

      {error ? (
        <div className="error-banner"><AlertTriangle size={16} /><span>{error}</span></div>
      ) : results.length === 0 && !executing ? (
        <div className="empty-results"><p>No results yet. Run a query to see data here.</p></div>
      ) : (
        <div className="results-container animate-fade-in">
          {strategicSummary && showStrategicPulse && (
            <div className="strategic-pulse-dashboard glass-panel animate-slide-up" style={{ marginBottom: '20px', padding: '20px' }}>
              <div className="pulse-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                <div className="pulse-title-group" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="icon-badge-gold" style={{ background: 'rgba(245, 158, 11, 0.1)', padding: '8px', borderRadius: '8px', color: '#fbbf24' }}><TrendingUp size={18} /></div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1rem', color: '#fff' }}>Strategic Business Pulse</h4>
                    <p className="text-xs text-muted" style={{ margin: 0 }}>Expert AI-driven financial growth analysis</p>
                  </div>
                </div>
                <button className="icon-btn-tool" onClick={() => setShowStrategicPulse(false)}><X size={14} /></button>
              </div>
              <div className="pulse-overview text-sm" style={{ background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '8px', marginBottom: '15px', borderLeft: '3px solid #6366f1', color: 'var(--text-secondary)' }}>
                <span style={{ color: '#818cf8', fontWeight: 'bold' }}>EXECUTIVE SUMMARY: </span>
                {strategicSummary.executive_overview}
              </div>
              <div className="pulse-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '15px' }}>
                {strategicSummary.insights?.map((insight: any, i: number) => (
                  <div key={i} className="kpi-card glass-panel" style={{ padding: '15px' }}>
                    <span className="kpi-title" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '5px' }}>{insight.title}</span>
                    <div className="kpi-value-row" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="kpi-value" style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#fff' }}>{insight.value}</span>
                      <span className={`kpi-trend ${insight.trend}`} style={{ color: insight.trend === 'up' ? '#10b981' : '#ef4444' }}>
                        {insight.trend === 'up' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                      </span>
                    </div>
                    <p className="kpi-desc" style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '5px', margin: 0 }}>{insight.description}</p>
                  </div>
                ))}
              </div>
              <div className="optimization-row" style={{ background: 'rgba(99, 102, 241, 0.05)', padding: '15px', borderRadius: '12px' }}>
                <div className="opt-title text-xs text-muted" style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '10px' }}>
                  <Zap size={10} /> <span>STRATEGIC OPTIMIZATION OPPORTUNITIES</span>
                </div>
                <div className="opt-list" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {strategicSummary.optimizations?.map((opt: any, i: number) => (
                    <div key={i} className="opt-item" style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className={`opt-badge ${opt.impact}`} style={{ 
                        fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', 
                        background: opt.impact === 'high' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                        color: opt.impact === 'high' ? '#f87171' : '#fbbf24'
                      }}>
                        {opt.impact.toUpperCase()} IMPACT
                      </span>
                      <span className="opt-area" style={{ color: '#818cf8', fontWeight: '500' }}>[{opt.area}]</span>
                      <span className="opt-text" style={{ color: 'var(--text-secondary)' }}>{opt.suggestion}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <div className="main-viz-area">
            {viewMode === 'table' ? renderTable() : renderChart()}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="explorer-container">
      {!isPrintingLocal && (
        <div className="explorer-sidebar glass-panel">
          <div className="sidebar-header-area">
            <h3>Schema Explorer</h3>
            <button className="icon-btn" onClick={fetchSchema} title="Refresh Schema" disabled={loading}>
              <RefreshCw size={16} className={loading ? 'spinning' : ''} />
            </button>
          </div>
          <div className="schema-tree scrollbar-custom">
            {schema.map(db => (
              <div key={db.name} className="db-node">
                <div className="node-header db-header" onClick={() => toggleDb(db.name)}>
                  {expandedDbs[db.name] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <Database size={14} />
                  <span>{db.name}</span>
                </div>
                {expandedDbs[db.name] && (
                  <div className="table-list">
                    {db.tables.map(table => (
                      <div key={table.name} className="table-node">
                        <div className="node-header table-header" onClick={() => toggleTable(db.name, table.name)}>
                          {expandedTables[`${db.name}.${table.name}`] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                          <TableIcon size={12} />
                          <span>{table.name}</span>
                        </div>
                        {expandedTables[`${db.name}.${table.name}`] && (
                          <div className="column-list">
                            {table.columns.map(col => (
                              <div key={col.name} className="column-node group">
                                <Columns size={10} />
                                <span className="col-name">{col.name}</span>
                                <button className="annotate-btn" onClick={() => handleAnnotate(table.name, col.name)}>
                                  <Bookmark size={10} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="explorer-main">
        {!isPrintingLocal && (
          <div className="editor-area glass-panel">
            <div className="editor-toolbar">
              <div className="toolbar-left" style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <h4>SQL Editor</h4>
                <div className="quick-filters" style={{ position: 'relative' }}>
                  <button className="pill-btn" onClick={() => appendSql("created_at > CAST(now() AS TIMESTAMP) - INTERVAL '7 days'")}>Last 7 Days</button>
                  <button className="pill-btn" onClick={() => appendSql("created_at > CAST(now() AS TIMESTAMP) - INTERVAL '24 hours'")}>Last 24h</button>
                  <button className="pill-btn-clear" onClick={() => setSql("SELECT * FROM uploaded_csv LIMIT 10;")}>Reset</button>
                  <button className="icon-btn-tool" style={{ marginLeft: '10px', color: showTips ? '#818cf8' : 'var(--text-muted)' }} onClick={() => setShowTips(!showTips)}><HelpCircle size={14} /></button>
                  {showTips && (
                    <div className="sql-tips-overlay glass-panel animate-fade-in" style={{ position: 'absolute', top: '35px', left: '0', width: '280px', zIndex: 100, padding: '15px', border: '1px solid rgba(99, 102, 241, 0.3)', boxShadow: '0 10px 25px rgba(0,0,0,0.4)' }}>
                      <h5 style={{ color: '#818cf8', marginBottom: '10px', fontSize: '0.85rem' }}>DuckDB Dialect Tips</h5>
                      <ul style={{ padding: 0, margin: 0, listStyle: 'none', fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <li><strong style={{ color: '#e2e8f0' }}>Date Math:</strong> Use <code>CAST(now() AS TIMESTAMP) - INTERVAL 'X days'</code>.</li>
                        <li><strong style={{ color: '#e2e8f0' }}>Strings:</strong> Use single quotes <code>'text'</code>.</li>
                        <li><strong style={{ color: '#e2e8f0' }}>Joins:</strong> JOIN local tables with external DBs using tree identifiers.</li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>
              <button className="btn-primary run-btn" onClick={executeQuery} disabled={executing}><Play size={16} /><span>{executing ? 'Executing...' : 'Run Analysis'}</span></button>
            </div>
            <textarea className="sql-editor" value={sql} onChange={(e) => setSql(e.target.value)} spellCheck={false} />
          </div>
        )}

        <div className="results-area glass-panel">
          {!isPrintingLocal && (
            <div className="results-header no-print">
              <div className="toolbar-row">
                <div className="toolbar-section">
                  <h4>Analysis Results</h4>
                  {results.length > 0 && <span className="results-count">{results.length} rows</span>}
                </div>
                <div className="toolbar-divider"></div>
                <div className="toolbar-section view-toggle-group">
                  <button className={`view-btn ${viewMode === 'table' ? 'active' : ''}`} onClick={() => setViewMode('table')}><TableIcon size={14} /><span>Table</span></button>
                  <button className={`view-btn ${viewMode === 'chart' ? 'active' : ''}`} onClick={() => setViewMode('chart')} disabled={results.length === 0}><TrendingUp size={14} /><span>Chart</span></button>
                </div>
                <div className="toolbar-divider"></div>
                <div className="toolbar-section">
                  <button className={`stat-toggle-btn ${excludeOutliers ? 'active' : ''}`} onClick={() => setExcludeOutliers(!excludeOutliers)}><Zap size={14} /><span>Clean Data</span></button>
                </div>
                <div className="toolbar-divider"></div>
                <div className="toolbar-section export-group">
                  <button className="icon-btn download-btn" onClick={downloadCSV}><FileText size={14} /></button>
                  <button className="icon-btn download-btn" onClick={printResults}><Printer size={14} /></button>
                </div>
              </div>
            </div>
          )}
          {renderResultsArea()}
        </div>
      </div>

      {showSemanticModal && (
        <div className="modal-overlay animate-fade-in" style={{ zIndex: 1000 }}>
          <div className="semantic-modal glass-panel">
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div className="icon-pulse-indigo"><Bookmark size={18} /></div>
                <div>
                  <h3>Semantic Intelligence</h3>
                  <p className="text-xs text-muted">Teaching AI about {selectedCol?.table}.{selectedCol?.col}</p>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowSemanticModal(false)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <div className="input-group">
                <label>Business Meaning</label>
                <textarea placeholder="e.g. Total revenue after VAT..." value={semanticDef} onChange={(e) => setSemanticDef(e.target.value)} />
              </div>
              <div className="input-group">
                <label>Logical Rule (SQL Hint)</label>
                <input type="text" placeholder="e.g. sum(amount * 0.85)" value={semanticLogic} onChange={(e) => setSemanticLogic(e.target.value)} />
              </div>
              <div className="semantic-tip"><Sparkles size={14} /><span>AI will prioritize this rule over raw technical names.</span></div>
            </div>
            <div className="modal-footer">
              <button className="pill-btn-clear" onClick={() => setShowSemanticModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={saveSemantic} disabled={savingSemantic}>{savingSemantic ? 'Syncing...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Explorer;
