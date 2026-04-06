import { useState, useEffect } from 'react';
import { Save, ShieldCheck, Cpu, Database, Check } from 'lucide-react';

export default function Settings() {
  const [keys, setKeys] = useState({
    openai_key: '',
    anthropic_key: '',
    groq_key: '',
    gemini_key: '',
  });
  const [preferred, setPreferred] = useState('gemini');
  const [health, setHealth] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/api/ai/config')
      .then(res => res.json())
      .then(data => {
        setHealth(data);
        setPreferred(data.preferred);
      });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/ai/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...keys, preferred_provider: preferred })
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
        // Refresh health info
        const newHealth = await fetch('/api/ai/config').then(r => r.json());
        setHealth(newHealth);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard-page animate-fade-in" style={{ padding: '40px' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '2rem', margin: 0 }}>Workspace Settings</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Manage your AI model keys and database preferences.</p>
        </div>
        <button 
          className="btn-primary" 
          onClick={handleSave} 
          disabled={saving}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 24px' }}
        >
          {saved ? <Check size={18} /> : <Save size={18} />}
          {saving ? 'Saving...' : (saved ? 'Saved!' : 'Save All Changes')}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '32px' }}>
        <div className="glass-panel" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px' }}>
            <Cpu className="text-primary" size={24} />
            <h2 style={{ margin: 0, fontSize: '1.4rem' }}>AI Analyst Configuration</h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            {[
              { id: 'openai_key', name: 'OpenAI (GPT-4o)', placeholder: 'sk-proj-xxx', color: '#10a37f' },
              { id: 'anthropic_key', name: 'Anthropic (Claude 3.5)', placeholder: 'sk-ant-xxx', color: '#da7756' },
              { id: 'groq_key', name: 'Groq (Llama 3)', placeholder: 'gsk_xxx', color: '#f59e0b' },
              { id: 'gemini_key', name: 'Google Gemini', placeholder: 'AIzaSyxxx', color: '#4285f4' },
            ].map(provider => (
              <div key={provider.id} className="form-group">
                <label style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem', fontWeight: 600 }}>
                  <span style={{ color: provider.color }}>{provider.name}</span>
                  {health?.[provider.id.split('_')[0]] && <span style={{ color: '#10b981', fontSize: '0.75rem' }}>● Active</span>}
                </label>
                <input 
                  type="password" 
                  placeholder={provider.placeholder}
                  value={(keys as any)[provider.id]}
                  onChange={(e) => setKeys({...keys, [provider.id]: e.target.value})}
                  autoComplete="off"
                  style={{ width: '100%', padding: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', borderRadius: '10px', outline: 'none' }} 
                />
              </div>
            ))}
          </div>

          <div className="form-group" style={{ marginTop: '12px' }}>
            <label style={{ display: 'block', marginBottom: '12px', fontSize: '0.9rem', fontWeight: 600 }}>Primary Model Priority</label>
            <div style={{ display: 'flex', gap: '12px' }}>
              {['gemini', 'groq', 'openai', 'anthropic'].map(p => (
                <button 
                  key={p}
                  onClick={() => setPreferred(p)}
                  style={{ 
                    flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid',
                    borderColor: preferred === p ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                    background: preferred === p ? 'rgba(99, 102, 241, 0.15)' : 'rgba(0,0,0,0.1)',
                    color: preferred === p ? 'white' : 'var(--text-muted)',
                    textTransform: 'capitalize', cursor: 'pointer'
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="glass-panel" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <ShieldCheck className="text-secondary" size={20} />
              <h3 style={{ margin: 0 }}>Security Note</h3>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6', margin: 0 }}>
              Your API keys are stored in the backend's <strong>encrypted in-memory state</strong>. They are never written to disk. 
              Restarting the server will clear these keys from memory for maximum data safety.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <Database className="text-accent" size={20} />
              <h3 style={{ margin: 0 }}>Federated Engine</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Engine Version</span>
                <span style={{ color: 'white' }}>DuckDB 1.1.0</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>PG Compatibility</span>
                <span style={{ color: '#10b981' }}>Enabled (v2 Bridge)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Status</span>
                <span style={{ color: '#10b981' }}>Operational</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
