import { useState, useEffect, useRef } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { Share2, RefreshCw, X, Zap } from 'lucide-react';

interface LineageNode {
  id: string;
  label: string;
  group: string;
  type_name: string;
  x?: number;
  y?: number;
}

interface LineageLink {
  source: string;
  target: string;
  value: number;
  interaction_type: string;
}

interface LineageData {
  nodes: LineageNode[];
  links: LineageLink[];
}

const LineageMap = ({ onClose }: { onClose?: () => void }) => {
  const [data, setData] = useState<LineageData>({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const fgRef = useRef<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const resp = await fetch('http://localhost:3000/api/lineage');
      const json = await resp.json();
      setData(json);
    } catch (err) {
      console.error('Failed to fetch lineage', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getGroupColor = (group: string) => {
    switch (group.toLowerCase()) {
      case 'local': return '#2dd4bf'; // Teal
      case 'postgres': return '#60a5fa'; // Blue
      case 'mysql': return '#fb923c'; // Orange
      case 'duckdb': return '#a78bfa'; // Purple
      default: return '#94a3b8';
    }
  };

  return (
    <div className="lineage-overlay glass-panel animate-fade-in" style={{
      position: 'fixed',
      top: '5%',
      left: '5%',
      width: '90%',
      height: '90%',
      zIndex: 2000,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.1)',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
    }}>
      <div className="lineage-header" style={{
        padding: '20px',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(255,255,255,0.02)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="icon-badge-indigo" style={{ background: 'rgba(99, 102, 241, 0.1)', padding: '10px', borderRadius: '12px', color: '#818cf8' }}>
            <Share2 size={24} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 'bold' }}>Federated Relationship Map</h3>
            <p className="text-sm text-muted" style={{ margin: 0 }}>Discovering Join paths between Local Files & Remote Databases</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="icon-btn-tool" onClick={fetchData} title="Re-scan Links" disabled={loading}>
            <RefreshCw size={18} className={loading ? 'spinning' : ''} />
          </button>
          {onClose && (
            <button className="icon-btn-tool" onClick={onClose} style={{ color: '#f87171' }}>
              <X size={20} />
            </button>
          )}
        </div>
      </div>

      <div className="lineage-content" style={{ flex: 1, position: 'relative', background: '#0a0a0c' }}>
        {data.nodes.length === 0 && !loading && (
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
            <Zap size={48} color="rgba(255,255,255,0.1)" />
            <p className="text-muted mt-4">No relationships detected yet. Teaching the AI in the Explorer will help discover semantic links.</p>
          </div>
        )}

        <ForceGraph2D
          ref={fgRef}
          graphData={data}
          nodeLabel="label"
          nodeRelSize={6}
          nodeAutoColorBy="group"
          linkColor={() => 'rgba(255,255,255,0.15)'}
          linkWidth={1}
          linkDirectionalParticles={2}
          linkDirectionalParticleSpeed={0.005}
          nodeCanvasObject={(node: any, ctx, globalScale) => {
            const label = node.label;
            const fontSize = 12 / globalScale;
            ctx.font = `${fontSize}px Inter`;
            const textWidth = ctx.measureText(label).width;

            // Node Circle
            ctx.beginPath();
            ctx.arc(node.x, node.y, 6, 0, 2 * Math.PI, false);
            ctx.fillStyle = getGroupColor(node.group);
            ctx.fill();
            
            // Outer Glow
            ctx.shadowColor = getGroupColor(node.group);
            ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Label
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.fillText(label, node.x - textWidth / 2, node.y + 12);
          }}
          cooldownTicks={100}
        />

        <div className="legend-overlay" style={{
          position: 'absolute',
          bottom: '20px',
          left: '20px',
          padding: '15px',
          background: 'rgba(0,0,0,0.5)',
          backdropFilter: 'blur(10px)',
          borderRadius: '12px',
          border: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#2dd4bf' }}></div>
            <span>Local CSV / File</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#60a5fa' }}></div>
            <span>PostgreSQL Database</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#fb923c' }}></div>
            <span>MySQL Database</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#a78bfa' }}></div>
            <span>DuckDB Integrated</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LineageMap;
