import { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Search, 
  Database, 
  Table as TableIcon, 
  Columns, 
  Save, 
  RefreshCw, 
  FileJson,
  CheckCircle2,
  AlertCircle,
  Network,
  LayoutList
} from 'lucide-react';
import './KnowledgeBase.css';
import FederatedMap from '../components/visuals/FederatedMap';

interface MetadataRow {
  table_name: string;
  column_name: string;
  business_usage: string;
  tech_schema: string;
}



const KnowledgeBase = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [metadata, setMetadata] = useState<MetadataRow[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error', msg: string } | null>(null);
  const [showMap, setShowMap] = useState(false);



  const fetchMetadata = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:3000/api/metadata');
      const data = await res.json();
      if (data.status === 'success') {
        setMetadata(data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch metadata', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (tableName: string) => {
    setSaving(true);
    const tableRows = metadata.filter(m => m.table_name === tableName);
    try {
      const res = await fetch('http://localhost:3000/api/metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: tableRows })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setNotification({ type: 'success', msg: `Knowledge saved for ${tableName}` });
        setTimeout(() => setNotification(null), 3000);
      }
    } catch (err) {
      setNotification({ type: 'error', msg: 'Failed to save changes' });
    } finally {
      setSaving(false);
    }
  };

  const syncSchema = async () => {
    setLoading(true);
    try {
      // Fetch current schema from existing endpoint
      const res = await fetch('http://localhost:3000/api/schema');
      const data = await res.json();
      if (data.status === 'success') {
        const newRows: MetadataRow[] = [];
        data.databases.forEach((db: any) => {
          db.tables.forEach((table: any) => {
            // Check if table already exists in metadata
            const tableExists = metadata.some(m => m.table_name === table.name && m.column_name === '');
            if (!tableExists) {
              newRows.push({
                table_name: table.name,
                column_name: '',
                business_usage: '',
                tech_schema: JSON.stringify(table)
              });
            }
            
            table.columns.forEach((col: any) => {
              const colExists = metadata.some(m => m.table_name === table.name && m.column_name === col.name);
              if (!colExists) {
                newRows.push({
                  table_name: table.name,
                  column_name: col.name,
                  business_usage: '',
                  tech_schema: ''
                });
              }
            });
          });
        });

        if (newRows.length > 0) {
          setMetadata(prev => [...prev, ...newRows]);
          setNotification({ type: 'success', msg: `Discovered documentation for ${newRows.length} new elements` });
        } else {
          setNotification({ type: 'success', msg: 'Documentation is already up-to-date with schema' });
        }
        setTimeout(() => setNotification(null), 3000);
      }
    } catch (err) {
      console.error('Sync failed', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetadata();
  }, []);

  const updateUsage = (tableName: string, colName: string, usage: string) => {
    setMetadata(prev => prev.map(m => 
      (m.table_name === tableName && m.column_name === colName) 
        ? { ...m, business_usage: usage } 
        : m
    ));
  };

  const tables = Array.from(new Set(metadata.map(m => m.table_name)));
  const filteredTables = tables.filter(t => t.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="knowledge-container">
      <div className="knowledge-sidebar glass-panel">
        <div className="sidebar-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <BookOpen size={20} color="var(--accent-primary)" />
            <h3>Semantic Layer</h3>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              className={`icon-btn-tool ${showMap ? 'active' : ''}`} 
              onClick={() => setShowMap(!showMap)} 
              title={showMap ? "Switch to List View" : "Switch to Visual Map"}
            >
              {showMap ? <LayoutList size={16} /> : <Network size={16} />}
            </button>
            <button className="icon-btn-tool" onClick={syncSchema} title="Sync with DB Schema" disabled={loading}>
              <RefreshCw size={16} className={loading ? 'spinning' : ''} />
            </button>
          </div>
        </div>
        
        <div className="search-bar">
          <Search size={14} />
          <input 
            type="text" 
            placeholder="Search tables..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="table-list scrollbar-custom">
          {filteredTables.map(tableName => (
            <div 
              key={tableName} 
              className={`table-item ${selectedTable === tableName ? 'active' : ''}`}
              onClick={() => setSelectedTable(tableName)}
            >
              <TableIcon size={14} />
              <span>{tableName}</span>
              {metadata.filter(m => m.table_name === tableName && m.business_usage !== '').length > 0 && (
                <CheckCircle2 size={12} className="done-icon" />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="knowledge-main">
        {notification && (
          <div className={`kb-notification ${notification.type} animate-fade-in`}>
            {notification.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{notification.msg}</span>
          </div>
        )}

        {showMap ? (
          <FederatedMap />
        ) : selectedTable ? (
          <div className="doc-editor animate-fade-in">
            {/* ... selected table UI ... */}
            <div className="doc-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className="table-avatar">
                  <Database size={24} />
                </div>
                <div>
                  <h2>{selectedTable}</h2>
                  <p className="subtitle">Contextual Documentation & Business Logic</p>
                </div>
              </div>
              <button className="btn-save" onClick={() => handleSave(selectedTable)} disabled={saving}>
                <Save size={16} />
                <span>{saving ? 'Saving...' : 'Save Knowledge'}</span>
              </button>
            </div>

            <div className="doc-section">
              <div className="section-title">
                <BookOpen size={16} />
                <span>Business Purpose</span>
              </div>
              <textarea 
                className="usage-textarea"
                placeholder={`Describe what the ${selectedTable} table represents in your business...`}
                value={metadata.find(m => m.table_name === selectedTable && m.column_name === '')?.business_usage || ''}
                onChange={(e) => updateUsage(selectedTable, '', e.target.value)}
              />
            </div>

            <div className="doc-section">
              <div className="section-title">
                <Columns size={16} />
                <span>Column Descriptions (AI Training)</span>
              </div>
              <div className="column-grid">
                <div className="grid-header">
                  <span>Column Name</span>
                  <span>Semantic Meaning / Usage</span>
                </div>
                {metadata.filter(m => m.table_name === selectedTable && m.column_name !== '').map(col => (
                  <div key={col.column_name} className="grid-row">
                    <div className="col-tech-name">
                      <code>{col.column_name}</code>
                    </div>
                    <div className="col-usage-input">
                      <input 
                        type="text" 
                        placeholder="e.g. Transaction amount in local currency..."
                        value={col.business_usage}
                        onChange={(e) => updateUsage(selectedTable, col.column_name, e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="doc-section">
              <div className="section-title">
                <FileJson size={16} />
                <span>Technical Schema (Read-only)</span>
              </div>
              <pre className="schema-preview scrollbar-custom">
                {metadata.find(m => m.table_name === selectedTable && m.column_name === '')?.tech_schema 
                  ? JSON.stringify(JSON.parse(metadata.find(m => m.table_name === selectedTable && m.column_name === '')!.tech_schema), null, 2)
                  : "// Schema not synchronized"
                }
              </pre>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <BookOpen size={64} opacity={0.1} />
            <h2>Knowledge Base</h2>
            <p>Select a table to document its business logic and train the AI analyst.</p>
            <div className="kb-tips">
              <div className="tip">💡 <strong>AI Training:</strong> Explicit descriptions help the AI write better SQL.</div>
              <div className="tip">🔍 <strong>Semantic Search:</strong> Define what columns actually mean for your business.</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default KnowledgeBase;
