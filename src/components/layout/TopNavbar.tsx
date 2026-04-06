import { Search, Bell, User, Clock } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import './TopNavbar.css';

const TopNavbar = () => {
  const { refreshInterval, setRefreshInterval } = useAppStore();

  return (
    <header className="top-navbar">
      <div className="search-container glass-panel">
        <Search size={18} className="search-icon" />
        <input type="text" placeholder="Search dashboards, charts..." className="search-input" />
      </div>
      
      <div className="navbar-actions">
        {/* Refresh Scheduler */}
        <div className="refresh-scheduler glass-panel">
          <Clock size={16} className="text-muted" />
          <select 
            className="refresh-select"
            value={refreshInterval || ''}
            onChange={(e) => setRefreshInterval(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">No Auto-Refresh</option>
            <option value={1000 * 60 * 5}>Every 5 mins</option>
            <option value={1000 * 60 * 60}>Every 1 hour</option>
            <option value={1000 * 60 * 60 * 2}>Every 2 hours</option>
            <option value={1000 * 60 * 60 * 24}>Every 24 hours</option>
          </select>
        </div>

        <button className="icon-btn glass-panel">
          <Bell size={20} />
          <span className="badge"></span>
        </button>
        <button className="icon-btn glass-panel profile-btn">
          <User size={20} />
        </button>
      </div>
    </header>
  );
};

export default TopNavbar;
