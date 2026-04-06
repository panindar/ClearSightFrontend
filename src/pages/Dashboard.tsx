import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import './Dashboard.css';

const overviewData = [
  { name: 'Jan', revenue: 4000, queries: 2400 },
  { name: 'Feb', revenue: 3000, queries: 1398 },
  { name: 'Mar', revenue: 2000, queries: 9800 },
  { name: 'Apr', revenue: 2780, queries: 3908 },
  { name: 'May', revenue: 1890, queries: 4800 },
  { name: 'Jun', revenue: 2390, queries: 3800 },
  { name: 'Jul', revenue: 3490, queries: 4300 },
];

const queriesData = [
  { name: 'SELECT users', latency: 45 },
  { name: 'JOIN sales', latency: 120 },
  { name: 'GROUP BY region', latency: 85 },
  { name: 'AGGREGATE logs', latency: 290 },
];

const Dashboard = () => {
  // Live Data State mapped from the Rust Map-Reduce backend
  const [processedFiles, setProcessedFiles] = useState<Record<string, number>>({});
  const [dynamicChartData, setDynamicChartData] = useState<any[]>([]);

  useEffect(() => {
    // Poll the Rust map-reduce results every 2 seconds for completely realtime updates
    const interval = setInterval(() => {
      fetch('http://localhost:3000/api/results')
        .then(res => res.json())
        .then(data => {
          setProcessedFiles(data.results || data);
          if (data.default_graph && data.default_graph.length > 0) {
              setDynamicChartData(data.default_graph);
          }
        })
        .catch(err => console.error("Waiting for Backend...", err));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const hasFiles = Object.keys(processedFiles).length > 0;
  
  // Dynamically deduce keys for Rechart:
  // X-Axis = The first string property (like user_id)
  // Bar = The first number property (like accuracy/count)
  let yKey = "latency";
  let xKey = "name";
  let finalChartData = queriesData;
  let chartTitle = "Average Latency by Query (ms)";
  let isDynamic = false;

  if (dynamicChartData.length > 0) {
      const keys = Object.keys(dynamicChartData[0]);
      const mappedNumbers = keys.filter(k => typeof dynamicChartData[0][k] === 'number');
      const mappedStrings = keys.filter(k => typeof dynamicChartData[0][k] === 'string');
      
      if (mappedNumbers.length > 0 && mappedStrings.length > 0) {
          xKey = mappedStrings[0];
          yKey = mappedNumbers[0];
          finalChartData = dynamicChartData;
          chartTitle = `Auto-Graph: ${yKey.toUpperCase()} by ${xKey.toUpperCase()}`;
          isDynamic = true;
      }
  }

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h1>Business Overview</h1>
        <button className="btn-primary">+ New Chart</button>
      </div>
      
      {/* Live Polling Dynamic Backend Data */}
      {hasFiles && (
        <div style={{ marginBottom: "40px" }}>
          <h2 style={{ fontSize: "1.1rem", marginBottom: "15px", color: "var(--primary)" }}>Live Map-Reduce Datasets</h2>
          <div className="stats-grid">
            {Object.entries(processedFiles).map(([filename, rows], i) => (
              <div key={i} className="stat-card glass-panel" style={{ "--glass-blur": "12px", border: "1px solid rgba(136, 132, 216, 0.4)" } as React.CSSProperties}>
                <h3 title={filename} style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "var(--text-primary)" }}>{filename}</h3>
                <div className="stat-value" style={{ color: "#8884d8", marginTop: '8px' }}>{rows.toLocaleString()} Rows</div>
                <div className="stat-trend" style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginTop: '4px' }}>Parsed & Cached for AI</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Structural Glassmorphic Analytics Elements */}
      <h2 style={{ fontSize: "1.1rem", marginBottom: "15px", color: "var(--text-primary)" }}>System Operations Metrics</h2>
      <div className="stats-grid">
        {[
          { label: 'Total Queries', value: '1,234', trend: '+12%' },
          { label: 'Active Sessions', value: '42', trend: '+5%' },
          { label: 'Avg Latency', value: '12ms', trend: '-2%' },
          { label: 'Cloud Buffer', value: '1.2 TB', trend: '+8%' }
        ].map((stat, i) => (
          <div key={i} className="stat-card glass-panel" style={{ "--glass-blur": "8px" } as React.CSSProperties}>
            <h3>{stat.label}</h3>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-trend">{stat.trend}</div>
          </div>
        ))}
      </div>
      
      <div className="charts-area">
        <div className="chart-placeholder glass-panel" style={{ minHeight: "400px", padding: '24px' }}>
          <h3 style={{ marginBottom: "20px", fontSize: "1.2rem", color: "var(--text-primary)" }}>Revenue & Query Volume</h3>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <AreaChart data={overviewData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorQueries" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#82ca9d" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', color: 'var(--text-primary)' }}
                  itemStyle={{ color: 'var(--text-primary)' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#8884d8" fillOpacity={1} fill="url(#colorRevenue)" />
                <Area type="monotone" dataKey="queries" stroke="#82ca9d" fillOpacity={1} fill="url(#colorQueries)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        <div className={`chart-placeholder glass-panel ${isDynamic ? 'dynamic-active' : ''}`} style={{ minHeight: "400px", padding: '24px', border: isDynamic ? "1px solid rgba(136, 132, 216, 0.4)" : "" }}>
          <h3 style={{ marginBottom: "20px", fontSize: "1.2rem", color: isDynamic ? "var(--primary)" : "var(--text-primary)" }}>{chartTitle}</h3>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={finalChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey={xKey} stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                  contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', color: 'var(--text-primary)' }}
                />
                <Bar dataKey={yKey} fill="#8884d8" radius={[4, 4, 0, 0]} maxBarSize={45} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
