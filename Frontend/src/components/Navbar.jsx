import { NavLink } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useWeb3 } from '../utils/web3.js';
import { truncateAddress } from '../utils/formatting.js';
import { ROLE, ROLE_LABELS } from '../utils/roles.js';
import { useRole } from '../utils/roleContext.js';
import RefugeeSystemJSON from '../contracts/RefugeeSystem.json';

const ROLE_COLORS = {
  [ROLE.Refugee]:    'bg-orange-50 text-orange-700 border-orange-300',
  [ROLE.Government]: 'bg-blue-50 text-blue-800 border-blue-300',
  [ROLE.NGO]:        'bg-green-50 text-green-700 border-green-300',
};

const PORTAL_LINKS = {
  [ROLE.Refugee]:    [{ to: '/refugee', label: '🏠 My Portal' }],
  [ROLE.Government]: [{ to: '/government', label: '🏛️ Government Portal' }],
  [ROLE.NGO]:        [{ to: '/ngo', label: '🤝 NGO Portal' }],
};

export default function Navbar() {
  const { account, connectWallet, isConnected } = useWeb3();
  const { role, roleLoading } = useRole();

  const handleConnect = async () => {
    try { await connectWallet(); }
    catch (err) { toast.error(err.message || 'Failed to connect wallet.'); }
  };

  const links = PORTAL_LINKS[role] || [];

  return (
    <div>
      <div className="h-1.5 india-stripe" />
      <div className="bg-blue-900 text-white py-2 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-lg">🇮🇳</span>
            <div>
              <p className="text-xs font-bold text-orange-300 leading-tight">भारत सरकार | Government of India</p>
              <p className="text-xs text-blue-200 leading-tight">Ministry of Home Affairs — Foreigners Division</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-xs text-blue-300">
            <span>📞 1800-11-1363</span>
            <span>✉️ mha-foreigners@gov.in</span>
          </div>
        </div>
      </div>

      <nav className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <NavLink to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 via-white to-green-600 flex items-center justify-center shadow border border-slate-200">
                <span className="text-blue-800 font-black text-sm">RA</span>
              </div>
              <div>
                <p className="font-black text-slate-800 text-sm leading-tight">RefugeeAid India</p>
                <p className="text-xs text-slate-400 leading-tight">Blockchain Identity & Aid System</p>
              </div>
            </NavLink>

            <div className="hidden md:flex items-center gap-1">
              {links.map(({ to, label }) => (
                <NavLink key={to} to={to}
                  className={({ isActive }) =>
                    `px-4 py-2 rounded-lg text-sm font-semibold transition-all ${isActive ? 'bg-orange-50 text-orange-600' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`
                  }>{label}</NavLink>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:block text-xs font-mono text-slate-400 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block mr-1 animate-pulse" />
                {truncateAddress(RefugeeSystemJSON.address)}
              </span>

              {isConnected && !roleLoading && role !== ROLE.None && (
                <span className={`text-xs font-bold px-2 py-1 rounded-full border ${ROLE_COLORS[role]}`}>
                  {ROLE_LABELS[role]}
                </span>
              )}

              {isConnected ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-50 border border-green-200">
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-xs font-mono text-green-700">{truncateAddress(account)}</span>
                </div>
              ) : (
                <button onClick={handleConnect}
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white text-sm font-bold shadow-sm transition-all">
                  Connect Wallet
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>
    </div>
  );
}
