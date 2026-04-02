import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useWeb3 } from '../../utils/web3.js';
import { formatTimestamp } from '../../utils/formatting.js';
import { AID_ICONS, STATUS_LABELS, STATUS_COLORS } from '../../utils/roles.js';
import Spinner from '../../components/Spinner.jsx';

export default function NGOPortal() {
  const { contract, readContract, account } = useWeb3();
  const [profile, setProfile] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionPending, setActionPending] = useState(false);
  const [tab, setTab] = useState('assigned');
  const [noteModal, setNoteModal] = useState(null);
  const [note, setNote] = useState('');

  const loadData = useCallback(async () => {
    if (!readContract || !account) return;
    setLoading(true);
    try {
      const p = await readContract.getNGOProfile(account);
      setProfile({ name: p.name, supportedTypes: p.supportedTypes, active: p.active, fulfilledCount: Number(p.fulfilledCount) });

      const count = Number(await readContract.refugeeCount());
      const found = [];
      for (let id = 1; id <= count; id++) {
        const r = await readContract.refugees(id);
        const reqCount = Number(await readContract.getAidRequestCount(id));
        for (let i = 0; i < reqCount; i++) {
          const req = await readContract.aidRequests(id, i);
          if (req.assignedNGO.toLowerCase() === account.toLowerCase()) {
            found.push({
              refugee: { id, name: r.name, country: r.country, status: r.status },
              request: {
                index: i, aidType: req.aidType, description: req.description,
                status: STATUS_LABELS[Number(req.status)],
                timestamp: Number(req.timestamp), govNote: req.govNote, ngoNote: req.ngoNote,
              },
            });
          }
        }
      }
      setAssignments(found);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [readContract, account]);

  useEffect(() => { loadData(); }, [loadData]);

  async function handleFulfill() {
    setActionPending(true);
    try {
      const tx = await contract.fulfillRequest(noteModal.refugeeId, noteModal.reqIndex, note);
      await tx.wait();
      toast.success('Aid marked as fulfilled!');
      setNoteModal(null); setNote('');
      await loadData();
    } catch (err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setActionPending(false); }
  }

  async function handleDecline() {
    setActionPending(true);
    try {
      const tx = await contract.declineRequest(noteModal.refugeeId, noteModal.reqIndex, note);
      await tx.wait();
      toast.success('Request declined — returned to pending.');
      setNoteModal(null); setNote('');
      await loadData();
    } catch (err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setActionPending(false); }
  }

  const approved = assignments.filter(a => a.request.status === 'Approved');
  const fulfilled = assignments.filter(a => a.request.status === 'Fulfilled');

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-green-700 flex items-center justify-center text-white text-xl">🤝</div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">NGO Portal</h1>
            <p className="text-xs text-slate-400">Humanitarian Aid Organization Dashboard</p>
          </div>
        </div>
      </motion.div>

      {profile && (
        <div className="bg-gradient-to-r from-green-700 to-green-900 rounded-2xl p-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-80">Organization</p>
              <h2 className="text-xl font-black">{profile.name}</h2>
              <div className="flex flex-wrap gap-1 mt-2">
                {profile.supportedTypes.map(t => (
                  <span key={t} className="text-xs bg-white/20 px-2 py-0.5 rounded-full">{t}</span>
                ))}
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-black">{profile.fulfilledCount}</p>
              <p className="text-sm opacity-80">Aid fulfilled</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        {[['📋', 'Assigned', approved.length], ['✅', 'Fulfilled', fulfilled.length], ['📊', 'Total', assignments.length]].map(([icon, label, val]) => (
          <div key={label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3">
            <span className="text-2xl">{icon}</span>
            <div><p className="text-xs text-slate-400">{label}</p><p className="text-2xl font-bold text-slate-800">{val}</p></div>
          </div>
        ))}
      </div>

      <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-1">
        {[['assigned', `📋 Assigned (${approved.length})`], ['fulfilled', `✅ Fulfilled (${fulfilled.length})`]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === id ? 'bg-green-700 text-white shadow' : 'text-slate-500 hover:text-slate-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'assigned' && (
        <div className="space-y-4">
          {approved.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
              <p className="text-4xl mb-3">📭</p>
              <p className="text-slate-500 font-medium text-sm">No active assignments</p>
              <p className="text-slate-400 text-xs mt-1">The government will assign requests to your organization.</p>
            </div>
          ) : approved.map(({ refugee, request }) => (
            <motion.div key={`${refugee.id}-${request.index}`}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5"
            >
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center text-white font-bold">
                  {refugee.name.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-slate-800 text-sm">{refugee.name}</p>
                  <p className="text-xs text-slate-400">ID #{refugee.id} · {refugee.country}</p>
                </div>
                <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-medium">{refugee.status}</span>
              </div>

              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{AID_ICONS[request.aidType] || '📦'}</span>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{request.aidType}</p>
                    <p className="text-xs text-slate-400">{formatTimestamp(request.timestamp)}</p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[request.status]}`}>{request.status}</span>
              </div>

              {request.description && <p className="text-xs text-slate-500 bg-slate-50 rounded-lg p-2 mb-3">{request.description}</p>}
              {request.govNote && <p className="text-xs bg-blue-50 text-blue-700 rounded-lg px-3 py-1.5 mb-3">🏛️ Gov: {request.govNote}</p>}

              <div className="flex gap-3">
                <button onClick={() => setNoteModal({ refugeeId: refugee.id, reqIndex: request.index, action: 'fulfill' })}
                  className="flex-1 py-2 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors">
                  ✅ Mark as Fulfilled
                </button>
                <button onClick={() => setNoteModal({ refugeeId: refugee.id, reqIndex: request.index, action: 'decline' })}
                  className="flex-1 py-2 rounded-xl bg-red-50 text-red-600 border border-red-200 text-sm font-semibold hover:bg-red-100 transition-colors">
                  ✕ Decline
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {tab === 'fulfilled' && (
        <div className="space-y-3">
          {fulfilled.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
              <p className="text-4xl mb-3">📊</p>
              <p className="text-slate-500 font-medium text-sm">No fulfilled requests yet</p>
            </div>
          ) : fulfilled.map(({ refugee, request }) => (
            <div key={`${refugee.id}-${request.index}`} className="bg-white rounded-2xl border border-green-100 shadow-sm p-4 flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center text-xl flex-shrink-0">
                {AID_ICONS[request.aidType] || '📦'}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-semibold text-slate-800 text-sm">{request.aidType} → {refugee.name}</p>
                  <span className="text-xs text-green-600 font-medium">✓ Fulfilled</span>
                </div>
                <p className="text-xs text-slate-400">{formatTimestamp(request.timestamp)}</p>
                {request.ngoNote && <p className="text-xs text-green-600 mt-1">Note: {request.ngoNote}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {noteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm mx-4 space-y-4"
          >
            <h2 className="font-bold text-slate-800">
              {noteModal.action === 'fulfill' ? '✅ Mark as Fulfilled' : '✕ Decline Request'}
            </h2>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">
                {noteModal.action === 'fulfill' ? 'What aid was provided?' : 'Reason for declining'}
              </label>
              <textarea className="input-field resize-none" rows={3}
                placeholder={noteModal.action === 'fulfill' ? 'e.g. Delivered 2 weeks of food supplies…' : 'e.g. Outside our service area…'}
                value={note} onChange={e => setNote(e.target.value)} />
            </div>
            <div className="flex gap-3">
              <button onClick={noteModal.action === 'fulfill' ? handleFulfill : handleDecline} disabled={actionPending}
                className={`flex-1 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors ${noteModal.action === 'fulfill' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-500 hover:bg-red-600'}`}>
                {actionPending && <Spinner />}
                {noteModal.action === 'fulfill' ? 'Confirm Fulfilled' : 'Confirm Decline'}
              </button>
              <button onClick={() => { setNoteModal(null); setNote(''); }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors">
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
