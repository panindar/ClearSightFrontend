import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Send, Bot, User, X, Database, Save, Settings } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import './AIAssistant.css';

interface Message {
  id?: string;
  sender: 'user' | 'agent';
  text: string;
  sql?: string;
  chartResult?: any;
  chartName?: string;
  timestamp?: Date;
  isQueryPreview?: boolean;
}

const AIAssistant = () => {
  const { 
    isAIOpen, toggleAIAssistant, chatHistory, addMessage, addSavedChart,
    pendingQuery, clearPendingQuery, preferredProvider, activeProviders, setPreferredProvider, setActiveProviders
  } = useAppStore();
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [availableDatasets, setAvailableDatasets] = useState<string[]>([]);
  const [activeDataset, setActiveDataset] = useState<string>('');

  // Poll datasets, connections, and AI Config
  useEffect(() => {
    if (!isAIOpen) return;
    const fetchContext = async () => {
      try {
        const [resFiles, resConns, resConfig] = await Promise.all([
          fetch('http://localhost:3000/api/results'),
          fetch('http://localhost:3000/api/connections'),
          fetch('http://localhost:3000/api/ai/config')
        ]);
        const dataFiles = await resFiles.json();
        const dataConns = await resConns.json();
        const dataConfig = await resConfig.json();
        
        const files = Object.keys(dataFiles.results || {});
        const conns = (dataConns.connections || []).map((c: any) => c.name);
        
        const combined = [...files, ...conns];
        setAvailableDatasets(combined);
        setActiveProviders(dataConfig);
        
        if (combined.length > 0 && !activeDataset) {
          setActiveDataset(combined[0]);
        }
      } catch (err) {}
    };
    fetchContext();
    const intv = setInterval(fetchContext, 5000);
    return () => clearInterval(intv);
  }, [isAIOpen, activeDataset, setActiveProviders]);

  // Handle external triggers (like "Summarize" button)
  useEffect(() => {
    if (pendingQuery) {
      const { query, dataset } = pendingQuery;
      if (dataset) setActiveDataset(dataset);
      
      // We need to wait a bit for activeDataset to update before running
      const timer = setTimeout(() => {
        if (query.toUpperCase().startsWith('SUMMARIZE')) {
           handleRunQuery(query);
        } else {
           handleSendWithText(query);
        }
        clearPendingQuery();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [pendingQuery, activeDataset, clearPendingQuery]); // Added activeDataset and clearPendingQuery to dependencies

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isAIOpen) scrollToBottom();
  }, [chatHistory, isAIOpen]);

  const handleSendWithText = async (text: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: text,
      timestamp: new Date()
    };
    
    addMessage(userMessage);
    setIsTyping(true);

    try {
      const response = await fetch('http://localhost:3000/api/ai-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          text: userMessage.text, 
          filename: activeDataset || null,
          provider: preferredProvider
        }),
      });
      
      const data = await response.json();

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'agent',
        text: data.explanation || "SQL generated dynamically from backend Schema.",
        sql: data.sql,
        timestamp: new Date(),
        isQueryPreview: !!data.sql
      };
      
      setIsTyping(false);
      addMessage(aiResponse as any); 
    } catch (error) {
      setIsTyping(false);
      addMessage({
        id: (Date.now() + 1).toString(),
        sender: 'agent',
        text: "Error connecting to AI backend. Make sure the Rust Server is running.",
        timestamp: new Date()
      } as any);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim()) return;
    const text = inputText;
    setInputText('');
    await handleSendWithText(text);
  };

  const handleRunQuery = async (sql: string) => {
    setIsTyping(true);
    addMessage({ id: Date.now().toString(), sender: 'user', text: `Execute: \n${sql}`, timestamp: new Date() } as any);
    
    try {
      const response = await fetch('http://localhost:3000/api/query-db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql, filename: activeDataset || null })
      });
      const data = await response.json();
      setIsTyping(false);
      
      if (data.status === 'error') {
        addMessage({ 
          id: (Date.now() + 1).toString(), 
          sender: 'agent', 
          text: `❌ Query Error: ${data.message || 'Unknown database error.'}`,
          timestamp: new Date()
        } as any);
        return;
      }

      const formatData = JSON.stringify(data.data, null, 2);
      addMessage({ 
        id: (Date.now() + 1).toString(), 
        sender: 'agent', 
        text: `Execution Result from File [${activeDataset || 'Default'}]:\n\n${formatData}`,
        chartResult: data.data,
        chartName: `Analysis: ${sql.substring(0, 30)}...`,
        sql: sql,
        timestamp: new Date()
      } as any);
    } catch {
      setIsTyping(false);
      addMessage({ id: (Date.now() + 1).toString(), sender: 'agent', text: "Query failed to execute. Check backend logs.", timestamp: new Date() } as any);
    }
  };

  const saveToLibrary = (msg: Message) => {
    if (!msg.chartResult) return;
    
    // Simple heuristic to detect chart type from query text
    const text = (msg.text + " " + msg.sql).toLowerCase();
    let chartType: 'BarChart' | 'PieChart' | 'LineChart' = 'BarChart';
    
    if (text.includes('pie')) chartType = 'PieChart';
    else if (text.includes('line') || text.includes('trend') || text.includes('over time')) chartType = 'LineChart';

    addSavedChart({
      name: msg.chartName || "Untitled Analysis",
      type: chartType,
      query: msg.sql || "N/A",
      data: msg.chartResult
    });
    alert(`Saved securely to Charts Library as ${chartType}!`);
  };

  return (
    <>
      {!isAIOpen && (
        <button className="ai-toggle-btn glass-panel" onClick={toggleAIAssistant}>
          <Bot size={24} />
          <span>Ask AI Helper</span>
        </button>
      )}

      <div className={`ai-assistant-panel glass-panel ${isAIOpen ? 'open' : ''}`}>
        <div className="ai-header" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', padding: '16px 16px 8px 16px' }}>
            <div className="ai-title">
              <div className="ai-icon-wrapper">
                <Bot size={20} />
              </div>
              <h3>ClearSight AI</h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link to="/settings" className="close-btn" style={{ color: 'var(--text-muted)' }} title="AI Settings">
                <Settings size={18} />
              </Link>
              <button className="close-btn" onClick={toggleAIAssistant}>
                <X size={20} />
              </button>
            </div>
          </div>
          
          <div style={{ padding: '0 16px 16px 16px', width: '100%', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
             <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Active Data Context:</label>
             <select 
                value={activeDataset} 
                onChange={(e) => setActiveDataset(e.target.value)}
                style={{ width: '100%', padding: '6px', marginTop: '4px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', borderRadius: '4px', fontSize: '0.8rem', outline: 'none' }}
             >
                {availableDatasets.length === 0 && <option value="">No Datasets Uploaded</option>}
                {availableDatasets.map(db => (
                   <option key={db} value={db}>{db}</option>
                ))}
             </select>
          </div>
        </div>

        <div className="ai-chat-area">
          {chatHistory.map((msg: any, i: number) => (
            <div key={msg.id || i} className={`chat-bubble-wrapper ${msg.sender}`}>
              <div className="bubble-avatar">
                {msg.sender === 'agent' ? <Bot size={16} /> : <User size={16} />}
              </div>
              <div className={`chat-bubble ${msg.sender}-bubble`}>
                <p>{msg.text}</p>
                {msg.isQueryPreview && msg.sql && (
                  <div className="sql-preview" style={{ marginTop: '10px', padding: '10px', background: 'rgba(0,0,0,0.3)', borderRadius: '6px', fontSize: '0.85em', whiteSpace: 'pre-wrap' }}>
                    <code>{msg.sql}</code>
                  </div>
                )}
                {msg.isQueryPreview && (
                  <button className="run-query-btn" style={{ marginTop: '10px' }} onClick={() => handleRunQuery(msg.sql || "")}>
                    <Database size={14} /> Run Generated Query
                  </button>
                )}
                {msg.chartResult && (
                  <button className="run-query-btn" style={{ marginTop: '10px', background: 'rgba(136, 132, 216, 0.2)', color: '#a5a1f2', border: '1px solid rgba(136, 132, 216, 0.4)' }} onClick={() => saveToLibrary(msg)}>
                    <Save size={14} /> Save to Charts Library
                  </button>
                )}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className={`chat-bubble-wrapper agent`}>
               <div className="bubble-avatar"><Bot size={16} /></div>
               <div className={`chat-bubble agent-bubble`} style={{ fontStyle: 'italic', opacity: 0.7 }}>... analyzing schema ...</div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="ai-input-wrapper">
          <div className="provider-selector" style={{ padding: '0 16px 8px 16px', display: 'flex', gap: '8px', overflowX: 'auto', scrollbarWidth: 'none' }}>
            {['gemini', 'groq', 'openai', 'anthropic'].map(p => {
              const isActive = (activeProviders as any)[p];
              return (
                <button 
                  key={p}
                  onClick={() => setPreferredProvider(p)}
                  disabled={!isActive}
                  style={{ 
                    padding: '4px 10px', borderRadius: '20px', fontSize: '0.7rem', border: '1px solid',
                    background: preferredProvider === p ? 'rgba(99, 102, 241, 0.2)' : 'rgba(0,0,0,0.2)',
                    borderColor: preferredProvider === p ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                    color: preferredProvider === p ? 'white' : (isActive ? 'var(--text-muted)' : 'rgba(255,255,255,0.1)'),
                    cursor: isActive ? 'pointer' : 'not-allowed',
                    whiteSpace: 'nowrap',
                    opacity: isActive ? 1 : 0.5
                  }}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                  {preferredProvider === p && ' ✓'}
                </button>
              );
            })}
          </div>
          <div className="ai-input-area glass-input">
            <input 
              type="text" 
              className="ai-text-input" 
              placeholder="E.g., Generate a query for total sales..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            />
            <button className="ai-send-btn" onClick={handleSend} disabled={isTyping || availableDatasets.length === 0}>
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default AIAssistant;
