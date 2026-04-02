import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { ethers } from 'ethers';
import { useWeb3 } from '../../utils/web3.js';
import { validateName, validateCountry } from '../../utils/validation.js';
import { formatTimestamp } from '../../utils/formatting.js';
import { AID_TYPES, AID_ICONS, STATUS_LABELS, STATUS_COLORS } from '../../utils/roles.js';
import { useNotifications } from '../../utils/useNotifications.js';
import { generateRefugeePDF } from '../../utils/pdfReport.js';
import StatusTimeline from '../../components/StatusTimeline.jsx';
import Spinner from '../../components/Spinner.jsx';

const DOC_TYPES = ['Passport','UNHCR Card','National ID','Birth Certificate','Medical Record','Refugee Certificate','Other'];

async function hashFile(file) {
  const buf = await file.arrayBuffer();
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return '0x' + Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,'0')).join('');
}

export default function RefugeePortal() {
  const { contract, readContract, account } = useWeb3();
  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name:'', country:'', dateOfBirth:'', gender:'', contactNumber:'' });
  const [formErrors, setFormErrors] = useState({});
  const [regPending, setRegPending] = useState(false);
  const [requests, setRequests] = useState([]);
  const [aidType, setAidType] = useState('');
  const [aidDesc, setAidDesc] = useState('');
  const [aidPending, setAidPending] = useState(false);
  const [docs, setDocs] = useState([]);
  const [docFile, setDocFile] = useState(null);
  const [docHash, setDocHash] = useState('');
  const [docType, setDocType] = useState('');
  const [docPending, setDocPending] = useState(false);
  const [hashing, setHashing] = useState(false);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  const { notifications, markAllRead } = useNotifications(requests, profile?.id);

  const loadProfile = useCallback(async () => {
    if (!readContract || !account) return;
    setLoading(true);
    try {
      const rid = await readContract.walletToRefugeeId(account);
      if (Number(rid) === 0) { setProfile(null); setLoading(false); return; }
      const id = Number(rid);
      const r = await readContract.refugees(id);
      setProfile({ id, name:r.name, country:r.country, dateOfBirth:r.dateOfBirth, gender:r.gender, contactNumber:r.contactNumber, status:r.status, govVerified:r.govVerified });
      const reqCount = Number(await readContract.getAidRequestCount(id));
      const reqs = await Promise.all(Array.from({length:reqCount},(_,i)=>i).map(i =>
        readContract.aidRequests(id,i).then(r=>({ index:i, aidType:r.aidType, description:r.description, status:STATUS_LABELS[Number(r.status)], timestamp:Number(r.timestamp), govNote:r.govNote, ngoNote:r.ngoNote }))
      ));
      setRequests(reqs);
      const docCount = Number(await readContract.getDocumentCount(id));
      const docList = await Promise.all(Array.from({length:docCount},(_,i)=>i).map(i =>
        readContract.documents(id,i).then(d=>({ index:i, hash:d.hash, docType:d.docType, timestamp:Number(d.timestamp), govVerified:d.govVerified }))
      ));
      setDocs(docList);
    } catch(err) { console.error(err); }
    finally { setLoading(false); }
  }, [readContract, account]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  async function handleRegister(e) {
    e.preventDefault();
    const errs = {};
    if (!validateName(form.name).valid) errs.name = 'Required';
    if (!validateCountry(form.country).valid) errs.country = 'Required';
    if (!form.dateOfBirth) errs.dateOfBirth = 'Required';
    if (!form.gender) errs.gender = 'Required';
    setFormErrors(errs);
    if (Object.keys(errs).length) return;
    setRegPending(true);
    try {
      const tx = await contract.selfAddRefugee(form.name, form.country, form.dateOfBirth, form.gender, form.contactNumber);
      await tx.wait();
      toast.success('Profile registered on BharatSharan!');
      await loadProfile(); setTab('profile');
    } catch(err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setRegPending(false); }
  }

  async function handleAidRequest(e) {
    e.preventDefault();
    if (!aidType) { toast.error('Select aid type'); return; }
    setAidPending(true);
    try {
      const tx = await contract.submitAidRequest(aidType, aidDesc);
      await tx.wait();
      toast.success('Aid request submitted to MHA!');
      setAidType(''); setAidDesc('');
      await loadProfile();
    } catch(err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setAidPending(false); }
  }

  async function handleDocFile(e) {
    const file = e.target.files[0]; if (!file) return;
    setDocFile(file); setDocHash(''); setHashing(true);
    try { setDocHash(await hashFile(file)); } catch { toast.error('Hash failed.'); }
    finally { setHashing(false); }
  }

  async function handleDocUpload(e) {
    e.preventDefault();
    if (!docHash || !docType) { toast.error('Select file and type'); return; }
    setDocPending(true);
    try {
      const bytes32 = ethers.zeroPadValue(docHash, 32);
      const tx = await contract.addDocument(profile.id, bytes32, docType);
      await tx.wait();
      toast.success('Document hash stored on blockchain!');
      setDocFile(null); setDocHash(''); setDocType('');
      await loadProfile();
    } catch(err) { toast.error(err?.reason || err?.message || 'Failed.'); }
    finally { setDocPending(false); }
  }

  const TABS = [{ id:'profile', label:'👤 My Profile' }, { id:'requests', label:'📋 Aid Requests' }, { id:'documents', label:'📄 Documents' }];

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}}
        className="bg-gradient-to-r from-blue-600 to-cyan-500 rounded-2xl p-6 text-white"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🧑‍🤝‍🧑</span>
            <div>
              <h1 className="text-xl font-bold">Refugee / Migrant Portal</h1>
              <p className="text-sm opacity-80">BharatSharan · Ministry of Home Affairs, GoI</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Notification bell */}
            <div className="relative">
              <button onClick={() => { setShowNotifPanel(p => !p); if (notifications.length) markAllRead(); }}
                className="relative w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors">
                🔔
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </button>
              <AnimatePresence>
                {showNotifPanel && (
                  <motion.div initial={{opacity:0,y:8,scale:0.95}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8,scale:0.95}}
                    className="absolute right-0 top-12 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden"
                  >
                    <div className="p-3 border-b border-slate-100 flex items-center justify-between">
                      <p className="font-bold text-slate-700 text-sm">🔔 Notifications</p>
                      <button onClick={() => setShowNotifPanel(false)} className="text-slate-400 hover:text-slate-600 text-lg">×</button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-slate-400 text-xs text-center py-6">No new notifications</p>
                    ) : notifications.map(n => (
                      <div key={n.id} className={`p-3 border-b border-slate-50 ${n.status==='Fulfilled'?'bg-green-50':n.status==='Approved'?'bg-blue-50':'bg-red-50'}`}>
                        <p className="text-xs font-semibold text-slate-700">
                          {n.status==='Fulfilled'?'✅':n.status==='Approved'?'🏛️':'❌'} {n.aidType} request {n.status.toLowerCase()}
                        </p>
                        {(n.govNote||n.ngoNote) && <p className="text-xs text-slate-500 mt-0.5">{n.govNote||n.ngoNote}</p>}
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {/* PDF export */}
            {profile && (
              <button onClick={() => generateRefugeePDF(profile, docs, requests, [])}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/20 text-white text-xs font-semibold hover:bg-white/30 transition-colors">
                📄 Export PDF
              </button>
            )}
          </div>
        </div>
        <p className="text-sm opacity-75 mt-3">Manage your identity, documents, and humanitarian aid requests securely on the blockchain.</p>
      </motion.div>

      {/* Status Timeline */}
      {profile && (
        <StatusTimeline refugee={profile} requests={requests} />
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-white rounded-2xl border border-orange-100 shadow-sm p-1">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab===t.id ? 'bg-orange-500 text-white shadow' : 'text-slate-500 hover:text-slate-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Profile */}
      {tab === 'profile' && (
        <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-4">
          {profile ? (
            <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow"
                    style={{background:'linear-gradient(135deg,#FF9933,#138808)'}}>
                    {profile.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">{profile.name}</h2>
                    <p className="text-sm text-slate-400">BharatSharan ID #{profile.id}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${profile.govVerified ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    {profile.govVerified ? '✓ MHA Verified' : '⏳ Pending MHA Verification'}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200">{profile.status}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[['🌍 Country of Origin', profile.country], ['🎂 Date of Birth', profile.dateOfBirth], ['👤 Gender', profile.gender], ['📞 Contact', profile.contactNumber||'—']].map(([l,v])=>(
                  <div key={l} className="bg-orange-50 rounded-xl p-3 border border-orange-100">
                    <p className="text-xs text-slate-400">{l}</p>
                    <p className="text-sm font-semibold text-slate-700 mt-0.5">{v}</p>
                  </div>
                ))}
              </div>
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-600">
                📊 <strong>{requests.length}</strong> aid requests submitted · <strong>{docs.length}</strong> documents stored on blockchain
              </div>
              {!profile.govVerified && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700">
                  ⏳ Your profile is pending verification by the Ministry of Home Affairs. You will be notified once verified.
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-6">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-2xl">📝</span>
                <div>
                  <h2 className="font-bold text-slate-800">Register Your Profile</h2>
                  <p className="text-xs text-slate-400">Your data will be stored securely on the Ethereum blockchain</p>
                </div>
              </div>
              <form onSubmit={handleRegister} className="space-y-3">
                {[['name','Full Name (as per passport)','e.g. Ahmad Al-Hassan'],['country','Country of Origin','e.g. Afghanistan, Syria, Myanmar'],['contactNumber','Contact Number (optional)','e.g. +91 98765 43210']].map(([f,l,p])=>(
                  <div key={f}>
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">{l} {f!=='contactNumber'&&'*'}</label>
                    <input className="input-field" placeholder={p} value={form[f]} onChange={e=>setForm(prev=>({...prev,[f]:e.target.value}))} />
                    {formErrors[f] && <p className="text-xs text-red-500 mt-0.5">{formErrors[f]}</p>}
                  </div>
                ))}
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1 block">Date of Birth *</label>
                  <input type="date" className="input-field" value={form.dateOfBirth} onChange={e=>setForm(p=>({...p,dateOfBirth:e.target.value}))} />
                  {formErrors.dateOfBirth && <p className="text-xs text-red-500 mt-0.5">{formErrors.dateOfBirth}</p>}
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1 block">Gender *</label>
                  <select className="input-field" value={form.gender} onChange={e=>setForm(p=>({...p,gender:e.target.value}))}>
                    <option value="">Select gender</option>
                    {['Male','Female','Transgender','Prefer not to say'].map(g=><option key={g}>{g}</option>)}
                  </select>
                  {formErrors.gender && <p className="text-xs text-red-500 mt-0.5">{formErrors.gender}</p>}
                </div>
                <button type="submit" disabled={regPending} className="btn-primary">
                  {regPending && <Spinner />} {regPending ? 'Registering on BharatSharan…' : '🔗 Register on Blockchain'}
                </button>
              </form>
            </div>
          )}
        </motion.div>
      )}

      {/* Aid Requests */}
      {tab === 'requests' && (
        <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-4">
          {profile ? (
            <>
              <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-5">
                <h2 className="font-bold text-slate-800 mb-1">➕ Submit Aid Request</h2>
                <p className="text-xs text-slate-400 mb-3">Your request will be reviewed by MHA and assigned to an appropriate NGO.</p>
                <form onSubmit={handleAidRequest} className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-2 block">Type of Aid Needed *</label>
                    <div className="grid grid-cols-4 gap-2">
                      {AID_TYPES.map(t => (
                        <button key={t} type="button" onClick={() => setAidType(t)}
                          className={`py-2 rounded-xl border text-xs font-medium transition-all ${aidType===t ? 'bg-orange-500 text-white border-orange-500' : 'bg-orange-50 text-slate-600 border-orange-200 hover:border-orange-400'}`}>
                          {AID_ICONS[t]} {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-1 block">Describe Your Need</label>
                    <textarea className="input-field resize-none" rows={2} placeholder="Please describe your situation and specific requirements…" value={aidDesc} onChange={e=>setAidDesc(e.target.value)} />
                  </div>
                  <button type="submit" disabled={aidPending} className="btn-primary">
                    {aidPending && <Spinner />} {aidPending ? 'Submitting to MHA…' : '📤 Submit Request'}
                  </button>
                </form>
              </div>

              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-700">My Requests</h2>
                <span className="text-xs bg-orange-50 text-orange-600 border border-orange-200 px-2 py-0.5 rounded-full">{requests.length} total</span>
              </div>
              {requests.length === 0 ? (
                <div className="bg-white rounded-2xl border border-orange-100 p-10 text-center">
                  <p className="text-4xl mb-2">📭</p>
                  <p className="text-slate-500 text-sm">No requests submitted yet.</p>
                </div>
              ) : requests.map((req) => (
                <div key={req.index} className="bg-white rounded-2xl border border-orange-100 shadow-sm p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{AID_ICONS[req.aidType]||'📦'}</span>
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">{req.aidType}</p>
                        <p className="text-xs text-slate-400">{formatTimestamp(req.timestamp)}</p>
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[req.status]}`}>{req.status}</span>
                  </div>
                  {req.description && <p className="text-xs text-slate-500 mb-2 bg-slate-50 rounded-lg p-2">{req.description}</p>}
                  {req.govNote && <p className="text-xs bg-orange-50 text-orange-700 rounded-lg px-3 py-1.5 mt-1">🏛️ MHA Note: {req.govNote}</p>}
                  {req.ngoNote && <p className="text-xs bg-green-50 text-green-700 rounded-lg px-3 py-1.5 mt-1">🤝 NGO Note: {req.ngoNote}</p>}
                </div>
              ))}
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-orange-100 p-10 text-center text-slate-400 text-sm">Please register your profile first.</div>
          )}
        </motion.div>
      )}

      {/* Documents */}
      {tab === 'documents' && (
        <motion.div initial={{opacity:0}} animate={{opacity:1}} className="space-y-4">
          {profile ? (
            <>
              <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-5">
                <h2 className="font-bold text-slate-800 mb-1">📤 Upload Document</h2>
                <p className="text-xs text-slate-400 mb-3">Only the SHA-256 hash of your document is stored — never the actual file.</p>
                <form onSubmit={handleDocUpload} className="space-y-3">
                  <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-orange-200 rounded-xl cursor-pointer hover:border-orange-400 hover:bg-orange-50 transition-colors">
                    <input type="file" className="hidden" onChange={handleDocFile} />
                    {docFile ? <p className="text-xs font-semibold text-slate-700">📄 {docFile.name}</p> : <p className="text-xs text-slate-400">📁 Click to select document</p>}
                  </label>
                  {hashing && <p className="text-xs text-slate-400 animate-pulse">Computing SHA-256 hash…</p>}
                  {docHash && <p className="text-xs font-mono text-slate-500 bg-slate-50 rounded-lg p-2 break-all border border-slate-200">{docHash}</p>}
                  <select className="input-field" value={docType} onChange={e=>setDocType(e.target.value)}>
                    <option value="">Select document type</option>
                    {DOC_TYPES.map(t=><option key={t}>{t}</option>)}
                  </select>
                  <button type="submit" disabled={docPending||hashing||!docHash} className="btn-primary">
                    {docPending && <Spinner />} {docPending ? 'Storing on blockchain…' : '⛓️ Store Hash on BharatSharan'}
                  </button>
                </form>
              </div>

              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-700">My Documents</h2>
                <span className="text-xs bg-orange-50 text-orange-600 border border-orange-200 px-2 py-0.5 rounded-full">{docs.length} stored</span>
              </div>
              {docs.length === 0 ? (
                <div className="bg-white rounded-2xl border border-orange-100 p-10 text-center">
                  <p className="text-4xl mb-2">📭</p>
                  <p className="text-slate-500 text-sm">No documents uploaded yet.</p>
                </div>
              ) : docs.map((doc) => (
                <div key={doc.index} className="bg-white rounded-2xl border border-orange-100 shadow-sm p-4 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-xl flex-shrink-0">📄</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-semibold text-slate-800 text-sm">{doc.docType}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${doc.govVerified ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                        {doc.govVerified ? '✓ MHA Verified' : '⏳ Pending'}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-400 break-all">{doc.hash}</p>
                    <p className="text-xs text-slate-400 mt-1">{formatTimestamp(doc.timestamp)}</p>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-orange-100 p-10 text-center text-slate-400 text-sm">Please register your profile first.</div>
          )}
        </motion.div>
      )}
    </div>
  );
}
