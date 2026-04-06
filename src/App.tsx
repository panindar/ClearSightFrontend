import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Datasets from './pages/Datasets';
import Charts from './pages/Charts';
import Explorer from './pages/Explorer';
import Settings from './pages/Settings';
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
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;
