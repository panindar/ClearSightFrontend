import React, { useEffect, useState, useRef } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { Loader2, Zap, Info, Database, FileSpreadsheet } from 'lucide-react';
import './FederatedMap.css';

interface Node {
  id: string;
  label: string;
  group: string;
  type_name: string;
  x?: number;
  y?: number;
}

interface Link {
  source: string;
  target: string;
  value: number;
  interaction_type: string;
}

interface GraphData {
  nodes: Node[];
  links: Link[];
}

const FederatedMap: React.FC = () => {
  const [data, setData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoverNode, setHoverNode] = useState<Node | null>(null);
  const graphRef = useRef<any>(null);

  const fetchData = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/lineage');
      const json = await res.json();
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

  const getColor = (group: string) => {
    switch (group) {
      case 'local': return '#10b981'; // Emerald
      case 'postgres': return '#6366f1'; // Indigo
      case 'mysql': return '#f59e0b'; // Amber
      default: return '#94a3b8'; // Slate
    }
  };

  const getIcon = (type: string) => {
    return type === 'table' ? <FileSpreadsheet size={12} /> : <Database size={12} />;
  };

  if (loading) {
    return (
      <div className="map-loader">
        <Loader2 className="spinning" size={32} />
        <span>Mapping Federated Lineage...</span>
      </div>
    );
  }

  return (
    <div className="federated-map-container glass-panel">
      <div className="map-header">
        <div className="header-badge">
          <Zap size={14} className="glow-icon" />
          <span>Active Visual Lineage</span>
        </div>
        <div className="legend">
          <div className="legend-item"><span className="dot local"></span> Local</div>
          <div className="legend-item"><span className="dot postgres"></span> Postgres</div>
          <div className="legend-item"><span className="dot mysql"></span> MySQL</div>
        </div>
      </div>

      <div className="canvas-wrapper">
        {data && (
          <ForceGraph2D
            ref={graphRef}
            graphData={data}
            nodeLabel="label"
            nodeColor={n => getColor((n as Node).group)}
            nodeRelSize={6}
            linkColor={() => 'rgba(255, 255, 255, 0.2)'}
            linkWidth={1.5}
            linkDirectionalParticles={4}
            linkDirectionalParticleSpeed={0.01}
            linkDirectionalParticleWidth={1.5}
            linkDirectionalParticleColor={() => 'rgba(255, 255, 255, 0.8)'}
            onNodeHover={setHoverNode}
            backgroundColor="rgba(0,0,0,0)"
            d3AlphaDecay={0.05}
            d3VelocityDecay={0.4}
            cooldownTicks={100}
          />
        )}
      </div>

      {hoverNode && (
        <div className="node-tooltip animate-fade-in">
          <div className="tooltip-header" style={{ color: getColor(hoverNode.group) }}>
            {getIcon(hoverNode.type_name)}
            <span>{hoverNode.label}</span>
          </div>
          <div className="tooltip-body">
            <div className="stat">Source: <strong>{hoverNode.group}</strong></div>
            <div className="stat">Type: <strong>{hoverNode.type_name}</strong></div>
          </div>
        </div>
      )}

      <div className="map-footer">
        <Info size={14} />
        <span>Nodes represent tables. Pulsing lines indicate discovered join relationships.</span>
      </div>
    </div>
  );
};

export default FederatedMap;
