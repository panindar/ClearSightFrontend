import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Database, PieChart, Search, BookOpen, Settings, Share2 } from 'lucide-react';
import './Sidebar.css';



const Sidebar = () => {
  return (
    <aside className="sidebar glass-panel">
      <div className="sidebar-header">
        <div className="logo-glow"></div>
        <h2>ClearSight</h2>
      </div>
      
      <nav className="sidebar-nav">
        <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <LayoutDashboard size={20} />
          <span>Dashboards</span>
        </NavLink>
        <NavLink to="/datasets" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Database size={20} />
          <span>Datasets</span>
        </NavLink>
        <NavLink to="/charts" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <PieChart size={20} />
          <span>Charts</span>
        </NavLink>
        <NavLink to="/explorer" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Search size={20} />
          <span>Explorer</span>
        </NavLink>
        <NavLink to="/lineage" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Share2 size={20} className="icon-pulse-teal" />
          <span>Lineage Map</span>
        </NavLink>
        <NavLink to="/knowledge" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <BookOpen size={20} />
          <span>Knowledge Base</span>
        </NavLink>
        <div className="nav-divider"></div>
        <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Settings size={20} />
          <span>Settings</span>
        </NavLink>
      </nav>
    </aside>
  );
};

export default Sidebar;
