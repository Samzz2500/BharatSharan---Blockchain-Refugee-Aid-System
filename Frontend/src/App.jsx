import { useState, useEffect, useCallback, Component } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useWeb3 } from './utils/web3.js';
import { ROLE } from './utils/roles.js';
import { RoleContext, useRole } from './utils/roleContext.js';

import LandingPage from './pages/LandingPage.jsx';
import RefugeePortal from './pages/refugee/RefugeePortal.jsx';
import GovernmentPortal from './pages/government/GovernmentPortal.jsx';
import NGOPortal from './pages/ngo/NGOPortal.jsx';
import Navbar from './components/Navbar.jsx';

// Catch render crashes and show them instead of blank page
class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-red-50 p-8">
          <div className="bg-white rounded-2xl border border-red-200 shadow p-6 max-w-xl w-full">
            <h2 className="text-red-600 font-bold text-lg mb-2">⚠️ Application Error</h2>
            <p className="text-slate-600 text-sm mb-3">Something crashed. Check the browser console (F12) for details.</p>
            <pre className="text-xs bg-red-50 rounded-lg p-3 overflow-auto text-red-700 border border-red-100">
              {this.state.error?.message}
              {'\n'}
              {this.state.error?.stack?.split('\n').slice(0, 6).join('\n')}
            </pre>
            <button onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors">
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function RoleGate({ required, children }) {
  const { role, roleLoading } = useRole();
  if (roleLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-orange-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 text-sm">Verifying your role on blockchain…</p>
        </div>
      </div>
    );
  }
  if (role === required) return children;
  return <Navigate to="/" replace />;
}

export default function App() {
  const { readContract, account, isConnected } = useWeb3();
  const [role, setRole] = useState(ROLE.None);
  const [roleLoading, setRoleLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const refreshRole = useCallback(() => setRefreshKey(k => k + 1), []);

  useEffect(() => {
    if (!isConnected || !readContract || !account) {
      setRole(ROLE.None);
      setRoleLoading(false);
      return;
    }
    setRoleLoading(true);
    readContract.getRole(account)
      .then(r => setRole(Number(r)))
      .catch(err => { console.error('getRole failed:', err); setRole(ROLE.None); })
      .finally(() => setRoleLoading(false));
  }, [isConnected, readContract, account, refreshKey]);

  return (
    <ErrorBoundary>
      <RoleContext.Provider value={{ role, roleLoading, refreshRole }}>
        <div className="min-h-screen text-slate-800">
          <Navbar />
          <main>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/refugee/*" element={
                <RoleGate required={ROLE.Refugee}><RefugeePortal /></RoleGate>
              } />
              <Route path="/government/*" element={
                <RoleGate required={ROLE.Government}><GovernmentPortal /></RoleGate>
              } />
              <Route path="/ngo/*" element={
                <RoleGate required={ROLE.NGO}><NGOPortal /></RoleGate>
              } />
            </Routes>
          </main>
          <Toaster position="bottom-right" toastOptions={{
            style: { background: '#fff', color: '#1e293b', border: '1px solid #e2e8f0', boxShadow: '0 4px 24px rgba(0,0,0,0.08)' },
            success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }} />
        </div>
      </RoleContext.Provider>
    </ErrorBoundary>
  );
}
