import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNavbar from './TopNavbar';
import AIAssistant from '../ai/AIAssistant';
import { useAppStore } from '../../store/useAppStore';
import './Layout.css';

const Layout = () => {
  const { isPrinting } = useAppStore();

  return (
    <div className={`layout-container ${isPrinting ? 'print-view-root' : ''}`}>
      <Sidebar />
      <div className="main-content">
        <TopNavbar />
        <main className="page-content animate-fade-in">
          <Outlet />
        </main>
      </div>
      <AIAssistant />
    </div>
  );
};

export default Layout;
