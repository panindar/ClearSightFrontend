import { useState } from 'react';
import { Trash2, BarChart2, PieChart as PieChartIcon, TrendingUp, Edit2, Check, Search, Box, Download } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#71717a'];

export default function Charts() {
  const { savedCharts, removeSavedChart, updateChartType, renameChart, updateChartDescription } = useAppStore();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [printingId, setPrintingId] = useState<string | null>(null);

  const handleDeleteConfirm = () => {
    if (confirmDeleteId) {
      removeSavedChart(confirmDeleteId);
      setConfirmDeleteId(null);
    }
  };

  const startEditing = (chart: any) => {
    setEditingId(chart.id);
    setEditName(chart.name);
    setEditDescription(chart.description || '');
  };

  const saveChanges = () => {
    if (editingId && editName.trim()) {
      renameChart(editingId, editName);
      updateChartDescription(editingId, editDescription);
    }
    setEditingId(null);
  };

  const filteredCharts = savedCharts.filter((chart: any) => 
    chart.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    chart.query.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleExport = (id: string) => {
    setPrintingId(id);
    const originalTitle = document.title;
    const chart = savedCharts.find(c => c.id === id);
    if (chart) {
        document.title = `ClearSight_${chart.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`;
    }

    setTimeout(() => {
      window.print();
      setTimeout(() => {
        setPrintingId(null);
        document.title = originalTitle;
      }, 500);
    }, 100);
  };

  // ── Helper: Process Chart Data ──────────────────────────────────────────
  const getChartDataInfo = (chart: any) => {
    let xKey = 'name';
    let yKey = 'value';
    let processedData = chart.data || [];
    let stackKeys: string[] = [];
    let isStacked = false;
    let isAccuracyMode = false;

    if (processedData.length > 0) {
      const keys = Object.keys(processedData[0]);
      
      // Better numeric detection (coercing strings if necessary)
      const numKeys = keys.filter(k => {
        const v = processedData[0][k];
        return typeof v === 'number' || (!isNaN(Number(v)) && v !== '' && v !== null);
      });
      const strKeys = keys.filter(k => typeof processedData[0][k] === 'string' && !numKeys.includes(k));

      // Look for Accuracy Pattern: total_count and accurate_count
      const hasTotal = keys.includes('total_count');
      const hasAccurate = keys.includes('accurate_count');
      
      if (hasTotal && hasAccurate) {
        isAccuracyMode = true;
        yKey = 'accurate_count';
        xKey = keys.find(k => k !== 'total_count' && k !== 'accurate_count' && typeof processedData[0][k] === 'string') || keys[0];
        processedData = processedData.map((row: any) => {
          const nr = { ...row };
          numKeys.forEach(k => { nr[k] = Number(row[k]); });
          nr.remaining_count = Math.max(0, nr.total_count - nr.accurate_count);
          return nr;
        });
      } else if (keys.length >= 3) {
        // ... (existing pivoting logic, but with Number coercion)
        const detectedX = strKeys[0] || keys[0];
        const detectedY = numKeys[0] || keys[1];
        const seriesKey = keys.find(k => k !== detectedX && k !== detectedY) || keys[2];
        xKey = detectedX;
        yKey = detectedY;
        const pivotMap = new Map();
        const uniqueSeries = new Set<string>();
        processedData.forEach((row: any) => {
          const xVal = row[xKey];
          const sVal = String(row[seriesKey]);
          const v = Number(row[yKey]);
          uniqueSeries.add(sVal);
          if (!pivotMap.has(xVal)) pivotMap.set(xVal, { [xKey]: xVal });
          pivotMap.get(xVal)[sVal] = v;
        });
        processedData = Array.from(pivotMap.values());
        stackKeys = Array.from(uniqueSeries);
        isStacked = true;
      } else {
        xKey = strKeys[0] || keys[0] || 'name';
        yKey = numKeys[0] || keys[1] || 'value';
        processedData = processedData.map((row: any) => {
           const nr = { ...row };
           numKeys.forEach(k => { nr[k] = Number(row[k]); });
           return nr;
        });
      }
    }
    return { xKey, yKey, processedData, stackKeys, isStacked, isAccuracyMode };
  };

  const renderChartBody = (chart: any, isPrinting: boolean = false) => {
    const { xKey, yKey, processedData, stackKeys, isStacked, isAccuracyMode } = getChartDataInfo(chart);
    
    switch (chart.type) {
      case 'PieChart':
        const isSingleRowAcc = isAccuracyMode && processedData.length === 1;
        const pieData = isSingleRowAcc 
          ? [
              { name: 'Accurate Count', value: Number(processedData[0].accurate_count) },
              { name: 'Total Count', value: Number(processedData[0].remaining_count), fullTotal: Number(processedData[0].total_count) }
            ]
          : processedData;

        return (
          <PieChart margin={{ top: 20, right: 110, left: 110, bottom: 20 }}>
            <Pie data={pieData} cx="50%" cy="50%" outerRadius={110} innerRadius={60} paddingAngle={3} isAnimationActive={false} dataKey={isSingleRowAcc ? "value" : (isAccuracyMode ? "accurate_count" : yKey)} nameKey={isSingleRowAcc ? "name" : xKey}
              label={({ name, percent, value, x, y, midAngle }: any) => {
                const displayName = (name && name.length > 15) ? name.substring(0, 12) + '...' : (name || 'N/A');
                const RADIAN = Math.PI / 180;
                const angle = midAngle || 0;
                const ax = x + (Math.cos(-RADIAN * angle) * 12);
                const ay = y + (Math.sin(-RADIAN * angle) * 12);
                const formattedValue = typeof value === 'number' ? value.toLocaleString() : (value || 0);
                return (
                  <text x={ax} y={ay} fill="#334155" textAnchor={x > ax ? 'end' : 'start'} dominantBaseline="central" fontSize={10} fontWeight={600}>
                    {`${displayName}: ${formattedValue} (${((percent || 0) * 100).toFixed(0)}%)`}
                  </text>
                );
              }}
            >
              {pieData.map((_entry: any, index: number) => {
                const isTotalSlice = _entry.name === 'Total Count';
                const color = isTotalSlice 
                   ? (isPrinting ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.06)")
                   : COLORS[index % COLORS.length];
                return <Cell key={`cell-${index}`} fill={color} />;
              })}
            </Pie>
            <RechartsTooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
          </PieChart>
        );
      case 'LineChart':
        return (
          <LineChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey={xKey} stroke="#334155" fontSize={11} />
            <YAxis stroke="#334155" fontSize={11} />
            <RechartsTooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
            {isAccuracyMode ? (
              <>
                <Legend />
                <Line type="monotone" dataKey="accurate_count" name="Accurate Count" stroke="#6366f1" strokeWidth={3} dot={{ r: 5 }} isAnimationActive={false} />
                <Line type="monotone" dataKey="total_count" name="Total Count" stroke="rgba(255,255,255,0.3)" strokeDasharray="5 5" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
              </>
            ) : isStacked ? (
              <>
                <Legend />
                {stackKeys.map((key: string, index: number) => <Line key={key} type="monotone" dataKey={key} stroke={COLORS[index % COLORS.length]} strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />)}
              </>
            ) : <Line type="monotone" dataKey={yKey} stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />}
          </LineChart>
        );
      case 'AreaChart':
        return (
          <AreaChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <defs><linearGradient id={`areaGradient-${chart.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/><stop offset="95%" stopColor="#6366f1" stopOpacity={0}/></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey={xKey} stroke="#334155" fontSize={11} />
            <YAxis stroke="#334155" fontSize={11} />
            <RechartsTooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
            {isAccuracyMode ? (
              <>
                <Legend />
                <Area type="monotone" dataKey="total_count" name="Total Count" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.2)" isAnimationActive={false} />
                <Area type="monotone" dataKey="accurate_count" name="Accurate Count" fill="#6366f1" stroke="#6366f1" fillOpacity={0.4} isAnimationActive={false} />
              </>
            ) : isStacked ? (
              <>
                <Legend />
                {stackKeys.map((key, index) => <Area key={key} type="monotone" dataKey={key} stackId="1" stroke={COLORS[index % COLORS.length]} fill={COLORS[index % COLORS.length]} fillOpacity={0.6} isAnimationActive={false} />)}
              </>
            ) : <Area type="monotone" dataKey={yKey} stroke="#6366f1" fill={`url(#areaGradient-${chart.id})`} strokeWidth={2} isAnimationActive={false} />}
          </AreaChart>
        );
      default: // BarChart
        return (
          <BarChart data={processedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
            <XAxis dataKey={xKey} stroke="#334155" fontSize={11} />
            <YAxis stroke="#334155" fontSize={11} />
            <RechartsTooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
            {isAccuracyMode ? (
              <>
                <Bar dataKey="accurate_count" name="Accurate Count" stackId="a" fill="#6366f1" radius={[0, 0, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="remaining_count" name="Total Count" stackId="a" fill={isPrinting ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.06)"} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </>
            ) : isStacked ? (
              <>
                <Legend />
                {stackKeys.map((key, index) => <Bar key={key} dataKey={key} stackId="a" fill={COLORS[index % COLORS.length]} maxBarSize={45} isAnimationActive={false} />)}
              </>
            ) : <Bar dataKey={yKey} fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={45} isAnimationActive={false} />}
          </BarChart>
        );
    }
  };

  return (
    <div className="dashboard-page animate-fade-in">
      <div className="page-header no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <h1>Saved Charts Library</h1>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div className="glass-panel" style={{ display: 'flex', alignItems: 'center', padding: '6px 12px', gap: '8px', minWidth: '240px' }}>
            <Search size={16} className="text-muted" />
            <input type="text" placeholder="Filter by name..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ background: 'none', border: 'none', color: 'white', outline: 'none', fontSize: '0.9rem', width: '100%' }} />
          </div>
          <button className="btn-primary">+ Create Chart</button>
        </div>
      </div>

      <div style={{ marginTop: '24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '20px' }} className="charts-grid-container">
        {filteredCharts.length === 0 ? (
          <div className="glass-panel" style={{ gridColumn: '1 / -1', padding: '100px 24px', textAlign: 'center' }}>
             <h3 style={{ color: 'var(--text-muted)' }}>{searchQuery ? "No matches found" : "No Analytics Pinned Yet"}</h3>
          </div>
        ) : (
          filteredCharts.map((chart: any) => {
            const isPrintingThis = printingId === chart.id;
            
            return (
              <div key={chart.id} className={`glass-panel chart-card ${isPrintingThis ? 'print-active' : ''}`} style={{ padding: '24px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                {/* ── Print Header Overlay (Two Column Layout) ── */}
                {isPrintingThis && (
                  <div className="print-only" style={{ marginBottom: '30px', borderBottom: '2px solid #f1f5f9', paddingBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                       <h2 style={{ color: '#6366f1', margin: 0, fontSize: '1.8rem' }}>Analytics Report</h2>
                       <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '4px' }}>ClearSight Intelligence • Federated Data View</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                       <p style={{ color: '#1e293b', fontWeight: 600, margin: 0 }}>Generated On</p>
                       <p style={{ color: '#64748b', fontSize: '0.85rem' }}>{new Date().toLocaleString()}</p>
                    </div>
                  </div>
                )}

                {!isPrintingThis && (
                  <div className="chart-card-actions no-print" style={{ position: 'absolute', top: '16px', right: '16px', display: 'flex', gap: '8px', zIndex: 10 }}>
                    <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', padding: '2px', border: '1px solid rgba(255,255,255,0.1)' }}>
                      <button onClick={() => updateChartType(chart.id, 'BarChart')} style={{ padding: '4px 8px', background: chart.type === 'BarChart' ? 'rgba(99, 102, 241, 0.2)' : 'none', border: 'none', borderRadius: '6px', color: chart.type === 'BarChart' ? '#818cf8' : 'var(--text-muted)', cursor: 'pointer' }}><BarChart2 size={16} /></button>
                      <button onClick={() => updateChartType(chart.id, 'LineChart')} style={{ padding: '4px 8px', background: chart.type === 'LineChart' ? 'rgba(99, 102, 241, 0.2)' : 'none', border: 'none', borderRadius: '6px', color: chart.type === 'LineChart' ? '#818cf8' : 'var(--text-muted)', cursor: 'pointer' }}><TrendingUp size={16} /></button>
                      <button onClick={() => updateChartType(chart.id, 'AreaChart')} style={{ padding: '4px 8px', background: chart.type === 'AreaChart' ? 'rgba(99, 102, 241, 0.2)' : 'none', border: 'none', borderRadius: '6px', color: chart.type === 'AreaChart' ? '#818cf8' : 'var(--text-muted)', cursor: 'pointer' }}><Box size={16} /></button>
                      <button onClick={() => updateChartType(chart.id, 'PieChart')} style={{ padding: '4px 8px', background: chart.type === 'PieChart' ? 'rgba(99, 102, 241, 0.2)' : 'none', border: 'none', borderRadius: '6px', color: chart.type === 'PieChart' ? '#818cf8' : 'var(--text-muted)', cursor: 'pointer' }}><PieChartIcon size={16} /></button>
                    </div>
                    <button onClick={() => handleExport(chart.id)} style={{ background: 'rgba(99, 102, 241, 0.12)', border: '1px solid rgba(99, 102, 241, 0.25)', borderRadius: '8px', padding: '6px 8px', color: '#818cf8', cursor: 'pointer' }}><Download size={14} /></button>
                    <button onClick={() => setConfirmDeleteId(chart.id)} style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '8px', padding: '6px 8px', color: '#f87171', cursor: 'pointer' }}><Trash2 size={14} /></button>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: isPrintingThis ? 'row' : 'column', gap: isPrintingThis ? '40px' : '0' }}>
                  <div style={{ flex: isPrintingThis ? '1.5' : '1', width: isPrintingThis ? '60%' : '100%' }}>
                    <div style={{ marginBottom: '16px', paddingRight: isPrintingThis ? '0' : '160px' }}>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <h3 style={{ margin: 0, color: isPrintingThis ? '#1e293b' : 'inherit', fontSize: isPrintingThis ? '1.4rem' : 'inherit' }}>{chart.name}</h3>
                        {!isPrintingThis && (
                          <button onClick={() => startEditing(chart)} className="no-print" style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', opacity: 0.5 }}><Edit2 size={14} /></button>
                        )}
                      </div>
                      {chart.description && (
                        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: isPrintingThis ? '#64748b' : 'var(--text-muted)', opacity: 0.8 }}>{chart.description}</p>
                      )}
                      <p style={{ color: isPrintingThis ? '#64748b' : 'var(--text-muted)', fontSize: '0.75rem', opacity: 0.6, marginTop: '4px', overflow: isPrintingThis ? 'visible' : 'hidden', textOverflow: isPrintingThis ? 'clip' : 'ellipsis', whiteSpace: isPrintingThis ? 'normal' : 'nowrap', fontFamily: 'monospace' }}>{chart.query}</p>
                    </div>
                    
                    <div style={{ height: isPrintingThis ? '450px' : '300px', width: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        {renderChartBody(chart, isPrintingThis)}
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {isPrintingThis && chart.description && (
                    <div style={{ flex: '1', display: 'flex', flexDirection: 'column', borderLeft: '1px solid #f1f5f9', paddingLeft: '30px' }}>
                       <h4 style={{ color: '#6366f1', fontSize: '1rem', marginBottom: '12px' }}>Analysis Overview</h4>
                       <p style={{ color: '#334155', fontSize: '1.1rem', lineHeight: '1.6', margin: 0, fontWeight: 500 }}>
                          {chart.description}
                       </p>
                    </div>
                  )}
                </div>

                {!isPrintingThis && (
                  <div className="chart-description-area no-print" style={{ marginTop: '16px' }}>
                    <textarea placeholder="Add insights..." value={chart.description || ''} onChange={(e) => updateChartDescription(chart.id, e.target.value)} style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px', color: 'var(--text-secondary)', fontSize: '0.8rem', minHeight: '50px', outline: 'none' }} />
                  </div>
                )}
                
                <p className="no-print" style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '12px', textAlign: 'right', opacity: 0.5 }}>Pinned {new Date(chart.timestamp).toLocaleDateString()}</p>
                {isPrintingThis && (
                  <p className="print-only" style={{ color: '#94a3b8', fontSize: '0.75rem', marginTop: '40px', textAlign: 'center' }}>
                    This report was generated by ClearSight Analytics Engine. All rights reserved.
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ── Edit Metadata Modal ── */}
      {editingId && (
        <div className="modal-backdrop animate-fade-in" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '20px' }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '450px', padding: '32px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ marginBottom: '24px' }}>
              <h2 style={{ margin: 0, fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Edit2 size={20} className="text-primary" />
                Edit Chart Details
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '4px' }}>Update how this insight appears in your library.</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="form-group">
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>Chart Name</label>
                <input 
                  className="glass-input" 
                  value={editName} 
                  onChange={(e) => setEditName(e.target.value)} 
                  placeholder="e.g. Weekly Accuracy Report"
                  autoFocus
                  style={{ width: '100%', padding: '12px' }}
                />
              </div>

              <div className="form-group">
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>Description (Optional)</label>
                <textarea 
                  className="glass-input" 
                  value={editDescription} 
                  onChange={(e) => setEditDescription(e.target.value)} 
                  placeholder="Business context or notes..."
                  style={{ width: '100%', padding: '12px', minHeight: '100px', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button 
                  onClick={() => setEditingId(null)} 
                  className="btn-secondary" 
                  style={{ flex: 1, padding: '12px' }}
                >
                  Cancel
                </button>
                <button 
                  onClick={saveChanges} 
                  className="btn-primary" 
                  style={{ flex: 2, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                >
                  <Check size={18} />
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {confirmDeleteId && (
        <div className="modal-backdrop animate-fade-in" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
          <div className="glass-panel" style={{ maxWidth: '400px', padding: '32px', textAlign: 'center' }}>
            <div style={{ width: '64px', height: '64px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: '#ef4444' }}>
              <Trash2 size={32} />
            </div>
            <h3 style={{ margin: '0 0 8px' }}>Remove this chart?</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>This action cannot be undone. This chart will be removed from your saved library.</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setConfirmDeleteId(null)} className="btn-secondary" style={{ flex: 1 }}>Cancel</button>
              <button onClick={handleDeleteConfirm} className="btn-primary" style={{ flex: 1, background: '#ef4444', borderColor: '#ef4444' }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
