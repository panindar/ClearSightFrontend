import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Datasets from './pages/Datasets';
import Charts from './pages/Charts';
import Explorer from './pages/Explorer';
import LineageMap from './pages/LineageMap';
import Settings from './pages/Settings';
import KnowledgeBase from './pages/KnowledgeBase';
import OnboardingFlow from './components/onboarding/OnboardingFlow';

function App() {
  return (
    <>
      <OnboardingFlow />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="datasets" element={<Datasets />} />
          <Route path="charts" element={<Charts />} />
          <Route path="explorer" element={<Explorer />} />
          <Route path="lineage" element={<LineageMap />} />
          <Route path="settings" element={<Settings />} />
          <Route path="knowledge" element={<KnowledgeBase />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;
