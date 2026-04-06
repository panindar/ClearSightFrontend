import { useState, useEffect } from 'react';
import { 
  BarChart as LucideBarChart, 
  LineChart as LucideLineChart, 
  PieChart as LucidePieChart, 
  Database, 
  Columns, 
  Play, 
  FileText, 
  FileJson, 
  FileCode, 
  Printer, 
  AlertTriangle, 
  DatabaseBackup, 
  ChevronDown, 
  ChevronRight, 
  Table as TableIcon, 
  BookmarkPlus, 
  RefreshCw, 
  Box, 
  HelpCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  AreaChart,
  Area,
  Legend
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
  const [chartType, setChartType] = useState<'bar' | 'line' | 'area' | 'pie'>('bar');
  const [chartLayout, setChartLayout] = useState<'horizontal' | 'vertical'>('vertical');
  const [chartDescription, setChartDescription] = useState('');
  const [isPrintingLocal, setIsPrintingLocal] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const { addSavedChart } = useAppStore();

  const handleSaveToLibrary = () => {
    if (results.length === 0) return;
    const typeMap: Record<string, 'BarChart' | 'LineChart' | 'AreaChart' | 'PieChart'> = {
      'bar': 'BarChart',
      'line': 'LineChart',
      'area': 'AreaChart',
      'pie': 'PieChart'
    };
    addSavedChart({
      name: `Analysis: ${new Date().toLocaleTimeString()}`,
      type: typeMap[chartType] || 'BarChart',
      query: sql,
      data: results,
      description: chartDescription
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

  const executeQuery = async () => {
    setExecuting(true);
    setError(null);
    setWarnings([]);
    try {
      const res = await fetch('http://localhost:3000/api/query-db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setResults(data.data || []);
        setWarnings(data.warnings || []);
      } else {
        setError(data.message || 'Query failed');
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

  const downloadJSON = () => {
    if (results.length === 0) return;
    const blob = new Blob([JSON.stringify(results, null, 2)], { type: 'application/octet-stream' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clearsight_export_${new Date().getTime()}.json`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }, 5000);
  };

  const downloadXML = () => {
    if (results.length === 0) return;
    const headers = Object.keys(results[0]);
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<results>\n';
    results.forEach(row => {
      xml += '  <row>\n';
      headers.forEach(h => {
        const val = row[h];
        const cleanH = h.replace(/[^a-zA-Z0-9]/g, '_');
        xml += `    <${cleanH}>${val !== null && val !== undefined ? val : ''}</${cleanH}>\n`;
      });
      xml += '  </row>\n';
    });
    xml += '</results>';
    const blob = new Blob([xml], { type: 'application/octet-stream' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clearsight_export_${new Date().getTime()}.xml`;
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

  // ── Render Helpers ──────────────────────────────────────────────────────────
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

      {!error && results.length === 0 && !executing && (
        <div className="empty-results">
          <p>No results yet. Run a query to see data here.</p>
        </div>
      )}

      {!error && results.length > 0 && viewMode === 'table' && (
        <div className="table-wrapper scrollbar-custom">
          <table>
            <thead>
              <tr>
                {Object.keys(results[0]).map(key => (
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
      )}

      {!error && results.length > 0 && viewMode === 'chart' && (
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
              {!isPrintingLocal && (
                <div className="chart-analysis-area no-print">
                  <textarea
                    className="analysis-input"
                    placeholder="Add your analysis or chart description here..."
                    value={chartDescription}
                    onChange={(e) => setChartDescription(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="recharts-main-container">
              <ResponsiveContainer width="100%" height={500}>
                {(() => {
                  if (!results || results.length === 0) return null;
                  const keys = Object.keys(results[0]);
                  
                  // Better numeric detection (coercing strings if necessary)
                  const numKeys = keys.filter(k => {
                    const v = results[0][k];
                    return typeof v === 'number' || (!isNaN(Number(v)) && v !== '' && v !== null);
                  });
                  const strKeys = keys.filter(k => typeof results[0][k] === 'string' && !numKeys.includes(k));
                  const xKey = strKeys[0] || keys[0];
                  const hasTotal = 'total_count' in results[0];
                  const hasAccurate = 'accurate_count' in results[0];
                  const isAccMode = hasTotal && hasAccurate;
                  const yKey = isAccMode ? 'accurate_count' : (numKeys[0] || keys[1] || keys[0]);

                  // Universal Processing: Ensure all numeric fields are actual Numbers
                  const processedResults = results.map((r: any) => {
                    const nr: any = { ...r };
                    numKeys.forEach(k => { nr[k] = Number(r[k]); });
                    if (isAccMode) nr.remaining_count = Math.max(0, nr.total_count - nr.accurate_count);
                    return nr;
                  });

                  if (chartType === 'bar') {
                    return (
                      <BarChart data={processedResults} margin={{ top: 20, right: 30, left: 20, bottom: 60 }} layout={chartLayout} barGap={0}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey={xKey} tick={{fill: 'var(--chart-text)', fontSize: 10}} angle={-45} textAnchor="end" height={60} />
                        <YAxis tick={{fill: 'var(--chart-text)', fontSize: 10}} />
                        <Tooltip contentStyle={{backgroundColor: 'var(--surface)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px'}} />
                        <Legend verticalAlign="top" height={36}/>
                        {hasTotal && hasAccurate ? (
                          <>
                            <Bar dataKey="accurate_count" name="Accurate Count" stackId="a" fill="#6366f1" radius={[0, 0, 0, 0]} isAnimationActive={false} />
                            <Bar dataKey="remaining_count" name="Total Count" stackId="a" fill={isPrintingLocal ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.06)"} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                          </>
                        ) : (
                          <Bar dataKey={yKey} fill="#6366f1" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                        )}
                      </BarChart>
                    );
                  } else if (chartType === 'line') {
                    return (
                      <LineChart data={processedResults} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey={xKey} tick={{fill: 'var(--chart-text)', fontSize: 10}} />
                        <YAxis tick={{fill: 'var(--chart-text)', fontSize: 10}} />
                        <Tooltip contentStyle={{backgroundColor: 'var(--surface)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px'}} />
                        <Legend verticalAlign="top" height={36}/>
                        {isAccMode ? (
                          <>
                            <Line type="monotone" dataKey="accurate_count" name="Accurate Count" stroke="#6366f1" strokeWidth={3} dot={{fill: '#6366f1', r: 5}} isAnimationActive={false} />
                            <Line type="monotone" dataKey="total_count" name="Total Count" stroke="rgba(255,255,255,0.3)" strokeDasharray="5 5" strokeWidth={2} dot={{fill: 'rgba(255,255,255,0.3)', r: 3}} isAnimationActive={false} />
                          </>
                        ) : (
                          <Line type="monotone" dataKey={yKey} stroke="#6366f1" strokeWidth={2} dot={{fill: '#6366f1', r: 4}} isAnimationActive={false} />
                        )}
                      </LineChart>
                    );
                  } else if (chartType === 'area') {
                    return (
                      <AreaChart data={processedResults} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                        <defs><linearGradient id="colorY" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/></linearGradient></defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey={xKey} tick={{fill: 'var(--chart-text)', fontSize: 10}} />
                        <YAxis tick={{fill: 'var(--chart-text)', fontSize: 10}} />
                        <Tooltip contentStyle={{backgroundColor: 'var(--surface)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px'}} />
                        <Legend verticalAlign="top" height={36}/>
                        {isAccMode ? (
                          <>
                            <Area type="monotone" dataKey="total_count" name="Total Count" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.2)" isAnimationActive={false} />
                            <Area type="monotone" dataKey="accurate_count" name="Accurate Count" fill="#6366f1" stroke="#6366f1" fillOpacity={0.4} isAnimationActive={false} />
                          </>
                        ) : (
                          <Area type="monotone" dataKey={yKey} stroke="#6366f1" fillOpacity={1} fill="url(#colorY)" isAnimationActive={false} />
                        )}
                      </AreaChart>
                    );
                  } else if (chartType === 'pie') {
                    const pieData = isAccMode && results.length === 1 
                      ? [
                          { name: 'Accurate Count', value: Number(results[0].accurate_count) },
                          { name: 'Total Count', value: Math.max(0, Number(results[0].total_count) - Number(results[0].accurate_count)) }
                        ]
                      : processedResults;

                    return (
                      <PieChart margin={{ top: 20, right: 110, left: 110, bottom: 20 }}>
                        <Pie data={pieData} dataKey={isAccMode && results.length === 1 ? "value" : yKey} nameKey={isAccMode && results.length === 1 ? "name" : xKey} cx="50%" cy="50%" outerRadius={110} innerRadius={60} paddingAngle={3} isAnimationActive={false} labelLine={{ stroke: 'var(--chart-text)', strokeWidth: 1 }}
                          label={({ name, percent, midAngle, x, y, value }: any) => {
                            const displayName = (name && name.length > 20) ? name.substring(0, 18) + '...' : (name || 'N/A');
                            const RADIAN = Math.PI / 180;
                            const angle = midAngle || 0;
                            const ax = x + (Math.cos(-RADIAN * angle) * 12);
                            const ay = y + (Math.sin(-RADIAN * angle) * 12);
                            const formattedValue = typeof value === 'number' ? value.toLocaleString() : (value || 0);
                            return (
                              <text x={ax} y={ay} fill="var(--chart-text)" textAnchor={x > ax ? 'end' : 'start'} dominantBaseline="central" fontSize={11}>
                                {`${displayName}: ${formattedValue} (${((percent || 0) * 100).toFixed(0)}%)`}
                              </text>
                            );
                          }}
                        >
                          {pieData.map((_entry: any, index: number) => {
                            const isTotalSlice = _entry.name === 'Total Count';
                            const color = isTotalSlice 
                              ? (isPrintingLocal ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.06)")
                              : ['#6366f1', '#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#f59e0b'][index % 6];
                            return <Cell key={`cell-${index}`} fill={color} stroke="rgba(0,0,0,0.2)" />;
                          })}
                        </Pie>
                        <Tooltip contentStyle={{backgroundColor: 'var(--surface)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px'}} />
                      </PieChart>
                    );
                  }
                  return null;
                })()}
              </ResponsiveContainer>
            </div>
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
                            {table.columns.map(col => (<div key={col.name} className="column-node"><Columns size={10} /><span className="col-name">{col.name}</span></div>))}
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
                      <h5 style={{ color: '#818cf8', marginBottom: '10px', fontSize: '0.85rem' }}>DuckDB Dialect Tips (Experts)</h5>
                      <ul style={{ padding: 0, margin: 0, listStyle: 'none', fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <li><strong style={{ color: '#e2e8f0' }}>Date Math:</strong> Use <code>CAST(now() AS TIMESTAMP) - INTERVAL 'X days'</code> for remote Postgres compatibility.</li>
                        <li><strong style={{ color: '#e2e8f0' }}>Strings:</strong> Use single quotes <code>'text'</code> for strings, double quotes for column names.</li>
                        <li><strong style={{ color: '#e2e8f0' }}>Joins:</strong> Join Postgres with local CSVs using <code>uploaded_csv</code> table name.</li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>
              <button className="btn-primary run-btn" onClick={executeQuery} disabled={executing}><Play size={16} /><span>{executing ? 'Executing...' : 'Run Query'}</span></button>
            </div>
            <textarea className="sql-editor" value={sql} onChange={(e) => setSql(e.target.value)} spellCheck={false} />
          </div>
        )}

        <div className="results-area glass-panel">
          {!isPrintingLocal && (
            <div className="results-header no-print">
              <div className="toolbar-row">
                <div className="toolbar-section">
                  <h4>Results</h4>
                  {results.length > 0 && <span className="results-count">{results.length} rows</span>}
                </div>
                <div className="toolbar-divider"></div>
                <div className="toolbar-section view-toggle-group">
                  <button className={`view-btn ${viewMode === 'table' ? 'active' : ''}`} onClick={() => setViewMode('table')}><TableIcon size={14} /><span>Table</span></button>
                  <button className={`view-btn ${viewMode === 'chart' ? 'active' : ''}`} onClick={() => setViewMode('chart')} disabled={results.length === 0}><LucideBarChart size={14} /><span>Chart</span></button>
                  {viewMode === 'chart' && (
                    <div className="chart-type-mini-selector">
                      <button className={chartType === 'bar' ? 'active' : ''} onClick={() => setChartType('bar')}><LucideBarChart size={14} /></button>
                      <button className={chartType === 'line' ? 'active' : ''} onClick={() => setChartType('line')}><LucideLineChart size={14} /></button>
                      <button className={chartType === 'area' ? 'active' : ''} onClick={() => setChartType('area')}><Box size={14} /></button>
                      <button className={chartType === 'pie' ? 'active' : ''} onClick={() => setChartType('pie')}><LucidePieChart size={14} /></button>
                      <button className="icon-btn-tool" onClick={() => setChartLayout(chartLayout === 'vertical' ? 'horizontal' : 'vertical')}><RefreshCw size={12} /></button>
                    </div>
                  )}
                </div>
                <div className="toolbar-divider"></div>
                <div className="toolbar-section export-group">
                  {viewMode === 'chart' && <button className="icon-btn highlight-btn-alt" onClick={handleSaveToLibrary} title="Pin to Library"><BookmarkPlus size={14} /></button>}
                  <button className="icon-btn download-btn" onClick={downloadCSV}><FileText size={14} /></button>
                  <button className="icon-btn download-btn" onClick={downloadJSON}><FileJson size={14} /></button>
                  <button className="icon-btn download-btn" onClick={downloadXML}><FileCode size={14} /></button>
                  <button className="icon-btn download-btn" onClick={printResults}><Printer size={14} /></button>
                </div>
              </div>
            </div>
          )}
          {error && <div className="error-banner"><AlertTriangle size={16} /><span>{error}</span></div>}
          {renderResultsArea()}
        </div>
      </div>
    </div>
  );
};

export default Explorer;
