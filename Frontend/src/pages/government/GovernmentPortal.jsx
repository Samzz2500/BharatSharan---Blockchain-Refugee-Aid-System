import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { ethers } from 'ethers';
import { useWeb3 } from '../../utils/web3.js';
import { formatTimestamp } from '../../utils/formatting.js';
import { AID_ICONS, STATUS_LABELS, STATUS_COLORS } from '../../utils/roles.js';
import { generateRefugeePDF } from '../../utils/pdfReport.js';
import StatusTimeline from '../../components/StatusTimeline.jsx';
import Spinner from '../../components/Spinner.jsx';

async function hashFile(file) {
  const buf = await file.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return '0x' + Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,'0')).join('');
}

export default function GovernmentPortal() {
  const { contract, readContract } = useWeb3();
  const [tab, setTab] = useState('refugees');
  const [refugees, setRefugees] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [regForm, setRegForm] = useState({ name:'', country:'', dateOfBirth:'', gender:'', contactNumber:'', status:'Active' });
  const [regPending, setRegPending] = useState(false);
  const [ngoForm, setNgoForm] = useState({ address:'', name:'', types:[] });
  const [ngoPending, setNgoPending] = useState(false);
  const [selected, setSelected] = useState(null);
  const [selectedDocs, setSelectedDocs] = useState([]);
  const [selectedRequests, setSelectedRequests] = useState([]);
  const [approveModal, setApproveModal] = useState(null);
  const [assignNGO, setAssignNGO] = useState('');
  const [govNote, setGovNote] = useState('');
  const [actionPending, setActionPending] = useState(false);
  const [verifyFile, setVerifyFile] = useState(null);
  const [verifyHash, setVerifyHash] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);

  // Search & filter state
  const [search, setSearch] = useState('');
  const [filterCountry, setFilterCountry] = useState('');
  const [filterVerified, setFilterVerified] = useState('all'); // all | verified | pending
  const [filterStatus, setFilterStatus] = useState('');

  // Derived filtered list
  const filteredRefugees = refugees.filter(r => {
    const matchSearch = !search || r.name.toLowerCase().includes(search.toLowerCase()) || String(r.id).includes(search) || r.country.toLowerCase().includes(search.toLowerCase());
    const matchCountry = !filterCountry || r.country === filterCountry;
    const matchVerified = filterVerified === 'all' || (filterVerified === 'verified' ? r.govVerified : !r.govVerified);
    const matchStatus = !filterStatus || r.status === filterStatus;
    return matchSearch && matchCountry && matchVerified && matchStatus;
  });

  const uniqueCountries = [...new Set(refugees.map(r => r.country))].sort();

  const loadAll = useCallback(async () => {
    if (!readContract) return;
    setLoading(true);
    try {
      const count = Number(await readContract.refugeeCount());
      const list = await Promise.all(
        Array.from({ length: count }, (_, i) => i + 1).map(id =>
          readContract.refugees(id).then(r => ({
            id,
            name: r.name,
            country: r.country,
            dateOfBirth: r.dateOfBirth,
            gender: r.gender,
            contactNumber: r.contactNumber,
            status: r.status,
            govVerified: r.govVerified,
            wallet: r.wallet,
          }))
        )
      );
      setRefugees(list);

      const ngoCount = Number(await readContract.getNGOCount());
      const ngoList = await Promise.all(
        Array.from({ length: ngoCount }, (_, i) => i).map(async i => {
          const addr = await readContract.ngoList(i);
          const p = await readContract.getNGOProfile(addr);
          return { address: addr, name: p.name, supportedTypes: p.supportedTypes, active: p.active, fulfilledCount: Number(p.fulfilledCount) };
        })
      );
      setNgos(ngoList);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [readContract]);

  useEffect(() => { loadAll(); }, [loadAll]);

  async function selectRefugee(r) {
    setSelected(r);
    setVerifyFile(null); setVerifyHash(''); setVerifyResult(null);
    try {
      const docCount = Number(await readContract.getDocumentCount(r.id));
      const docs = await Promise.all(
        Array.from({ length: docCount }, (_, i) => i).map(i =>
          readContract.documents(r.id, i).then(d => ({
            index: i, hash: d.hash, docType: d.docType,
            timestamp: Number(d.timestamp), govVerified: d.govVerified,
          }))
        )
      );
      setSelectedDocs(docs);

      const reqCount = Number(await readContract.getAidRequestCount(r.id));
      const reqs = await Promise.all(
        Array.from({ length: reqCount }, (_, i) => i).map(i =>
          readContract.aidRequests(r.id, i).then(req => ({
            index: i, aidType: req.aidType, description: req.description,
            status: STATUS_LABELS[Number(req.status)], assignedNGO: req.assignedNGO,
            timestamp: Number(req.timestamp), govNote: req.govNote, ngoNote: req.ngoNote,
          }))
        )
      );
      setSelectedRequests(reqs);
    } catch (err) { console.error(err); }
  }

  async function handleGovVerify(id) {
    setActionPending(true);
    try {
      const tx = await contract.govVerifyRefugee(id);
      await tx.wait();
      toast.success('Refugee verified!');
      await loadAll();
      setSelected(prev => prev ? { ...prev, govVerified: true, status: 'Active' } : prev);
    } catch (err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setActionPending(false); }
  }

  async function handleVerifyDoc(refugeeId, docIndex) {
    setActionPending(true);
    try {
      const tx = await contract.govVerifyDocument(refugeeId, docIndex);
      await tx.wait();
      toast.success('Document verified!');
      setSelectedDocs(prev => prev.map((d, i) => i === docIndex ? { ...d, govVerified: true } : d));
    } catch (err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setActionPending(false); }
  }

  async function handleApprove() {
    if (!assignNGO) { toast.error('Select an NGO'); return; }
    setActionPending(true);
    try {
      const tx = await contract.approveAndAssignNGO(approveModal.refugeeId, approveModal.reqIndex, assignNGO, govNote);
      await tx.wait();
      toast.success('Request approved & NGO assigned!');
      setApproveModal(null); setAssignNGO(''); setGovNote('');
      await selectRefugee(selected);
    } catch (err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setActionPending(false); }
  }

  async function handleReject(refugeeId, reqIndex) {
    const note = window.prompt('Rejection reason:') || '';
    setActionPending(true);
    try {
      const tx = await contract.rejectAidRequest(refugeeId, reqIndex, note);
      await tx.wait();
      toast.success('Request rejected.');
      await selectRefugee(selected);
    } catch (err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setActionPending(false); }
  }

  async function handleRegisterRefugee(e) {
    e.preventDefault();
    setRegPending(true);
    try {
      const tx = await contract.addRefugee(regForm.name, regForm.country, regForm.dateOfBirth, regForm.gender, regForm.contactNumber, regForm.status);
      await tx.wait();
      toast.success('Refugee registered!');
      setRegForm({ name: '', country: '', dateOfBirth: '', gender: '', contactNumber: '', status: 'Active' });
      await loadAll();
    } catch (err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setRegPending(false); }
  }

  async function handleRegisterNGO(e) {
    e.preventDefault();
    if (!ethers.isAddress(ngoForm.address)) { toast.error('Invalid address'); return; }
    setNgoPending(true);
    try {
      const tx = await contract.registerNGO(ngoForm.address, ngoForm.name, ngoForm.types);
      await tx.wait();
      toast.success('NGO registered!');
      setNgoForm({ address: '', name: '', types: [] });
      await loadAll();
    } catch (err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setNgoPending(false); }
  }

  async function handleVerifyFile(e) {
    const file = e.target.files[0]; if (!file) return;
    setVerifyFile(file); setVerifyHash(''); setVerifyResult(null);
    setVerifyHash(await hashFile(file));
  }

  async function handleVerifyHash() {
    if (!selected || !verifyHash) return;
    try {
      const bytes32 = ethers.zeroPadValue(verifyHash, 32);
      const [found, index] = await readContract.verifyDocument(selected.id, bytes32);
      if (found) {
        const doc = await readContract.documents(selected.id, Number(index));
        setVerifyResult({ found: true, docType: doc.docType, timestamp: Number(doc.timestamp), govVerified: doc.govVerified });
      } else {
        setVerifyResult({ found: false });
      }
    } catch (err) { toast.error('Verification failed.'); }
  }

  const TABS = [
    { id: 'refugees', label: '👥 Refugees' },
    { id: 'register', label: '➕ Register' },
    { id: 'ngos', label: '🤝 NGOs' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-blue-900 flex items-center justify-center text-white text-xl">🏛️</div>
          <div>
            <h1 className="text-2xl font-black text-slate-800">Government Portal</h1>
            <p className="text-xs text-slate-400">Ministry of Home Affairs — Foreigners Division</p>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[['👥', 'Total Refugees', refugees.length], ['✅', 'Gov Verified', refugees.filter(r => r.govVerified).length], ['🤝', 'NGOs', ngos.length]].map(([icon, label, val]) => (
          <div key={label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3">
            <span className="text-2xl">{icon}</span>
            <div><p className="text-xs text-slate-400">{label}</p><p className="text-2xl font-bold text-slate-800">{val}</p></div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-1">
        {TABS.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setSelected(null); }}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === t.id ? 'bg-blue-800 text-white shadow' : 'text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Refugees tab */}
      {tab === 'refugees' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            {/* Search & Filter bar */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 space-y-2">
              <input className="input-field text-xs py-2" placeholder="🔍 Search by name, ID, or country…"
                value={search} onChange={e => setSearch(e.target.value)} />
              <div className="grid grid-cols-3 gap-2">
                <select className="input-field text-xs py-1.5" value={filterCountry} onChange={e => setFilterCountry(e.target.value)}>
                  <option value="">All Countries</option>
                  {uniqueCountries.map(c => <option key={c}>{c}</option>)}
                </select>
                <select className="input-field text-xs py-1.5" value={filterVerified} onChange={e => setFilterVerified(e.target.value)}>
                  <option value="all">All Status</option>
                  <option value="verified">✓ Verified</option>
                  <option value="pending">⏳ Pending</option>
                </select>
                <select className="input-field text-xs py-1.5" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                  <option value="">All Types</option>
                  {['Active','Pending','Relocated','Repatriated'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <p className="text-xs text-slate-400">{filteredRefugees.length} of {refugees.length} refugees</p>
            </div>

            {loading ? <p className="text-slate-400 text-sm p-4">Loading…</p> :
              filteredRefugees.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-slate-400 text-sm">No refugees match your filters.</div>
              ) : filteredRefugees.map(r => (
                <div key={r.id} onClick={() => selectRefugee(r)}
                  className={`bg-white rounded-2xl border shadow-sm p-4 cursor-pointer hover:shadow-md transition-all ${selected?.id === r.id ? 'border-blue-400 ring-1 ring-blue-300' : 'border-slate-100'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center text-white font-bold text-sm">{r.name.charAt(0)}</div>
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">{r.name}</p>
                        <p className="text-xs text-slate-400">#{r.id} · {r.country} · {r.status}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${r.govVerified ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                      {r.govVerified ? '✓ Verified' : '⏳ Pending'}
                    </span>
                  </div>
                </div>
              ))
            }
          </div>

          {selected && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4 overflow-y-auto max-h-[80vh]"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-800">{selected.name} <span className="text-slate-400 font-normal text-sm">#{selected.id}</span></h2>
                <div className="flex items-center gap-2">
                  <button onClick={() => generateRefugeePDF(selected, selectedDocs, selectedRequests, [])}
                    className="px-2 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs font-semibold hover:bg-red-100 transition-colors">
                    📄 PDF
                  </button>
                  {!selected.govVerified && (
                    <button onClick={() => handleGovVerify(selected.id)} disabled={actionPending}
                      className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-bold hover:bg-green-700 transition-colors">
                      ✓ Verify
                    </button>
                  )}
                </div>
              </div>

              {/* Status Timeline */}
              <StatusTimeline refugee={selected} requests={selectedRequests} />

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[['Country', selected.country], ['DOB', selected.dateOfBirth], ['Gender', selected.gender], ['Contact', selected.contactNumber || '—'], ['Status', selected.status]].map(([l, v]) => (
                  <div key={l} className="bg-slate-50 rounded-lg p-2"><p className="text-slate-400">{l}</p><p className="font-semibold text-slate-700">{v}</p></div>
                ))}
              </div>

              {/* Documents */}
              <div>
                <h3 className="font-semibold text-slate-700 text-sm mb-2">📄 Documents ({selectedDocs.length})</h3>
                {selectedDocs.length === 0 ? <p className="text-xs text-slate-400">No documents uploaded.</p> :
                  selectedDocs.map(doc => (
                    <div key={doc.index} className="flex items-center justify-between bg-slate-50 rounded-xl p-3 mb-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-700">{doc.docType}</p>
                        <p className="text-xs text-slate-400 font-mono truncate max-w-[160px]">{doc.hash}</p>
                        <p className="text-xs text-slate-400">{formatTimestamp(doc.timestamp)}</p>
                      </div>
                      {doc.govVerified ? (
                        <span className="text-xs text-green-600 font-bold">✓ Verified</span>
                      ) : (
                        <button onClick={() => handleVerifyDoc(selected.id, doc.index)} disabled={actionPending}
                          className="text-xs px-2 py-1 rounded-lg bg-blue-700 text-white font-medium hover:bg-blue-800 transition-colors">
                          Verify
                        </button>
                      )}
                    </div>
                  ))
                }
                <div className="mt-2 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-600 mb-1">🔍 Verify a file against stored hashes</p>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="file" className="hidden" onChange={handleVerifyFile} />
                    <span className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">Choose file</span>
                    {verifyFile && <span className="text-xs text-slate-500 truncate">{verifyFile.name}</span>}
                  </label>
                  {verifyHash && (
                    <button onClick={handleVerifyHash} className="mt-2 text-xs px-3 py-1.5 rounded-lg bg-blue-700 text-white font-medium hover:bg-blue-800 transition-colors">
                      Verify Hash
                    </button>
                  )}
                  {verifyResult && (
                    <div className={`mt-2 rounded-lg p-2 text-xs ${verifyResult.found ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
                      {verifyResult.found ? `✅ Match: ${verifyResult.docType} · ${formatTimestamp(verifyResult.timestamp)}${verifyResult.govVerified ? ' · Gov Verified' : ''}` : '❌ No matching hash found'}
                    </div>
                  )}
                </div>
              </div>

              {/* Aid Requests */}
              <div>
                <h3 className="font-semibold text-slate-700 text-sm mb-2">📋 Aid Requests ({selectedRequests.length})</h3>
                {selectedRequests.length === 0 ? <p className="text-xs text-slate-400">No requests submitted.</p> :
                  selectedRequests.map(req => (
                    <div key={req.index} className="bg-slate-50 rounded-xl p-3 mb-2">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-semibold text-slate-700">{AID_ICONS[req.aidType] || '📦'} {req.aidType}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[req.status]}`}>{req.status}</span>
                      </div>
                      {req.description && <p className="text-xs text-slate-500 mb-1">{req.description}</p>}
                      {req.status === 'Pending' && (
                        <div className="flex gap-2 mt-2">
                          <button onClick={() => setApproveModal({ refugeeId: selected.id, reqIndex: req.index })}
                            className="text-xs px-2 py-1 rounded-lg bg-blue-700 text-white font-medium hover:bg-blue-800 transition-colors">
                            ✓ Approve & Assign NGO
                          </button>
                          <button onClick={() => handleReject(selected.id, req.index)} disabled={actionPending}
                            className="text-xs px-2 py-1 rounded-lg bg-red-100 text-red-600 font-medium hover:bg-red-200 transition-colors">
                            ✕ Reject
                          </button>
                        </div>
                      )}
                      {req.govNote && <p className="text-xs text-blue-700 mt-1 bg-blue-50 rounded px-2 py-1">🏛️ {req.govNote}</p>}
                      {req.ngoNote && <p className="text-xs text-green-700 mt-1 bg-green-50 rounded px-2 py-1">🤝 {req.ngoNote}</p>}
                    </div>
                  ))
                }
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Register tab */}
      {tab === 'register' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h2 className="font-bold text-slate-800 mb-4">➕ Register Refugee</h2>
            <form onSubmit={handleRegisterRefugee} className="space-y-3">
              {[['name', 'Full Name'], ['country', 'Country of Origin'], ['contactNumber', 'Contact Number']].map(([f, l]) => (
                <div key={f}>
                  <label className="text-xs font-semibold text-slate-600 mb-1 block">{l}</label>
                  <input className="input-field" value={regForm[f]} onChange={e => setRegForm(p => ({ ...p, [f]: e.target.value }))} />
                </div>
              ))}
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Date of Birth</label>
                <input type="date" className="input-field" value={regForm.dateOfBirth} onChange={e => setRegForm(p => ({ ...p, dateOfBirth: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Gender</label>
                <select className="input-field" value={regForm.gender} onChange={e => setRegForm(p => ({ ...p, gender: e.target.value }))}>
                  <option value="">Select</option>
                  {['Male', 'Female', 'Other'].map(g => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Status</label>
                <select className="input-field" value={regForm.status} onChange={e => setRegForm(p => ({ ...p, status: e.target.value }))}>
                  {['Active', 'Pending', 'Relocated', 'Repatriated'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <button type="submit" disabled={regPending} className="btn-gov">
                {regPending && <Spinner />} Register Refugee
              </button>
            </form>
          </div>
        </div>
      )}

      {/* NGOs tab */}
      {tab === 'ngos' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h2 className="font-bold text-slate-800 mb-4">➕ Register NGO</h2>
            <form onSubmit={handleRegisterNGO} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">NGO Wallet Address</label>
                <input className="input-field font-mono text-xs" placeholder="0x…" value={ngoForm.address} onChange={e => setNgoForm(p => ({ ...p, address: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Organization Name</label>
                <input className="input-field" placeholder="e.g. UNHCR, Red Cross India" value={ngoForm.name} onChange={e => setNgoForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Supported Aid Types</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Food', 'Medical', 'Shelter', 'Education', 'Legal Aid', 'Clothing', 'Cash', 'Other'].map(t => (
                    <label key={t} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <input type="checkbox" checked={ngoForm.types.includes(t)}
                        onChange={e => setNgoForm(p => ({ ...p, types: e.target.checked ? [...p.types, t] : p.types.filter(x => x !== t) }))} />
                      {t}
                    </label>
                  ))}
                </div>
              </div>
              <button type="submit" disabled={ngoPending} className="btn-ngo">
                {ngoPending && <Spinner />} Register NGO
              </button>
            </form>
          </div>

          <div className="space-y-3">
            <h2 className="font-bold text-slate-700">Registered NGOs ({ngos.length})</h2>
            {ngos.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-slate-400 text-sm">No NGOs registered yet.</div>
            ) : ngos.map(ngo => (
              <div key={ngo.address} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-semibold text-slate-800 text-sm">🤝 {ngo.name}</p>
                  <span className="text-xs text-green-600 font-medium">{ngo.fulfilledCount} fulfilled</span>
                </div>
                <p className="text-xs font-mono text-slate-400 mb-2 truncate">{ngo.address}</p>
                <div className="flex flex-wrap gap-1">
                  {ngo.supportedTypes.map(t => (
                    <span key={t} className="text-xs bg-green-50 text-green-700 border border-green-200 px-2 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Approve modal */}
      {approveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md mx-4 space-y-4"
          >
            <h2 className="font-bold text-slate-800">✓ Approve & Assign NGO</h2>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Select NGO</label>
              <select className="input-field" value={assignNGO} onChange={e => setAssignNGO(e.target.value)}>
                <option value="">Choose NGO…</option>
                {ngos.map(n => <option key={n.address} value={n.address}>{n.name} ({n.supportedTypes.join(', ')})</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 mb-1 block">Note (optional)</label>
              <input className="input-field" placeholder="Approval note…" value={govNote} onChange={e => setGovNote(e.target.value)} />
            </div>
            <div className="flex gap-3">
              <button onClick={handleApprove} disabled={actionPending} className="btn-gov flex-1">
                {actionPending && <Spinner />} Approve
              </button>
              <button onClick={() => setApproveModal(null)}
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
