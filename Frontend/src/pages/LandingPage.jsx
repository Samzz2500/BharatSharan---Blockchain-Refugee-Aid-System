import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useWeb3 } from '../utils/web3.js';
import { ROLE } from '../utils/roles.js';
import { useRole } from '../utils/roleContext.js';

const PORTALS = [
  {
    role: ROLE.Refugee,
    icon: '🧑‍🤝‍🧑',
    title: 'Migrant / Refugee Portal',
    hindi: 'शरणार्थी पोर्टल',
    subtitle: 'For migrants, refugees & asylum seekers',
    desc: 'Register your identity, upload documents, submit requests for food, shelter, medical aid, and track your application status in real time.',
    features: ['Self-registration with biometric-grade ID', 'Secure document hash storage', 'Aid request submission', 'Real-time status tracking', 'QR-based identity card'],
    gradient: 'from-orange-500 to-amber-500',
    ring: 'ring-orange-400',
    path: '/refugee',
    selfRegister: true,
    badge: 'Open Registration',
    badgeColor: 'bg-orange-100 text-orange-700',
  },
  {
    role: ROLE.Government,
    icon: '🏛️',
    title: 'Government Portal',
    hindi: 'सरकारी पोर्टल',
    subtitle: 'Ministry of Home Affairs — Authorized Officials',
    desc: 'Register and verify refugees, authenticate documents, review and approve aid requests, assign NGOs, and generate compliance reports.',
    features: ['Refugee registration & verification', 'Document authentication', 'Aid request approval workflow', 'NGO assignment & management', 'Compliance dashboard'],
    gradient: 'from-blue-700 to-blue-900',
    ring: 'ring-blue-500',
    path: '/government',
    selfRegister: false,
    badge: 'Authorized Access Only',
    badgeColor: 'bg-blue-100 text-blue-800',
  },
  {
    role: ROLE.NGO,
    icon: '🤝',
    title: 'NGO / Aid Organization Portal',
    hindi: 'एनजीओ पोर्टल',
    subtitle: 'For registered humanitarian organizations',
    desc: 'View assigned refugees, accept or decline support requests, log aid provided, and track your organization\'s humanitarian impact on the blockchain.',
    features: ['View government-assigned cases', 'Accept / decline requests', 'Log aid delivery on-chain', 'Impact tracking dashboard', 'Transparent audit trail'],
    gradient: 'from-green-600 to-green-800',
    ring: 'ring-green-500',
    path: '/ngo',
    selfRegister: false,
    badge: 'Registered NGOs Only',
    badgeColor: 'bg-green-100 text-green-800',
  },
];

const STATS = [
  { value: '2.1M+', label: 'Registered Migrants in India', icon: '👥' },
  { value: '₹480Cr', label: 'Aid Distributed Annually', icon: '💰' },
  { value: '28', label: 'States & UTs Covered', icon: '🗺️' },
  { value: '340+', label: 'Partner NGOs Nationwide', icon: '🤝' },
];

const PARTNERS = [
  { name: 'UNHCR India', logo: '🇺🇳', desc: 'UN Refugee Agency' },
  { name: 'ICRC', logo: '🔴', desc: 'Red Cross India' },
  { name: 'CARITAS India', logo: '✝️', desc: 'Catholic Relief' },
  { name: 'Don Bosco', logo: '📚', desc: 'Education & Shelter' },
  { name: 'BOSCO', logo: '🏠', desc: 'Street Children Aid' },
  { name: 'Asha Kiran', logo: '🌟', desc: 'Women & Children' },
];

const TIMELINE = [
  { year: '2024', event: 'System conceptualized under Digital India initiative' },
  { year: 'Q1 2025', event: 'Pilot launched in Delhi NCR & West Bengal' },
  { year: 'Q3 2025', event: 'Expanded to 8 border states' },
  { year: '2026', event: 'National rollout across all 28 states & 8 UTs' },
];

export default function LandingPage() {
  const { isConnected, contract, connectWallet } = useWeb3();
  const { role, roleLoading, refreshRole } = useRole();
  const navigate = useNavigate();

  async function handleEnter(portal) {
    if (!isConnected) {
      try { await connectWallet(); } catch { return; }
    }
    if (role === portal.role) { navigate(portal.path); return; }
    if (role !== ROLE.None) {
      toast.error(`You are registered as ${['None','Refugee','Government','NGO'][role]}. Switch wallet to access this portal.`);
      return;
    }
    if (portal.selfRegister) {
      try {
        const tx = await contract.selfRegisterAsRefugee();
        await tx.wait();
        toast.success('Registered as Refugee! Loading your portal…');
        refreshRole();          // triggers role re-fetch in App
        navigate(portal.path);  // RoleGate shows spinner while re-fetching
      } catch (err) {
        toast.error(err?.reason || err?.message || 'Registration failed.');
      }
    } else {
      toast.error('Access requires authorization from the Ministry of Home Affairs.');
    }
  }

  return (
    <div className="space-y-0">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white">
        {/* Decorative circles */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-green-500/10 rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="relative max-w-7xl mx-auto px-4 py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
              <div className="inline-flex items-center gap-2 bg-orange-500/20 border border-orange-400/30 text-orange-300 text-xs font-bold px-4 py-1.5 rounded-full mb-4">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
                Digital India Initiative · Blockchain-Powered
              </div>
              <h1 className="text-4xl sm:text-5xl font-black leading-tight mb-2">
                राष्ट्रीय शरणार्थी
              </h1>
              <h1 className="text-4xl sm:text-5xl font-black leading-tight mb-4 text-orange-400">
                पहचान प्रणाली
              </h1>
              <h2 className="text-xl font-bold text-blue-200 mb-4">
                National Refugee Identity & Aid Management System
              </h2>
              <p className="text-blue-200 text-sm leading-relaxed mb-6 max-w-lg">
                A Government of India initiative under the Ministry of Home Affairs to provide
                transparent, tamper-proof identity management and humanitarian aid distribution
                for migrants and refugees using Ethereum blockchain technology.
              </p>
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2 bg-white/10 rounded-xl px-4 py-2 text-sm">
                  <span>🔒</span> <span>Immutable Records</span>
                </div>
                <div className="flex items-center gap-2 bg-white/10 rounded-xl px-4 py-2 text-sm">
                  <span>⚡</span> <span>Real-Time Verification</span>
                </div>
                <div className="flex items-center gap-2 bg-white/10 rounded-xl px-4 py-2 text-sm">
                  <span>🌍</span> <span>Cross-Border Access</span>
                </div>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
              className="grid grid-cols-2 gap-4"
            >
              {STATS.map(({ value, label, icon }) => (
                <div key={label} className="bg-white/10 backdrop-blur-sm rounded-2xl p-5 border border-white/10">
                  <p className="text-3xl mb-1">{icon}</p>
                  <p className="text-2xl font-black text-orange-400">{value}</p>
                  <p className="text-xs text-blue-200 mt-1 leading-snug">{label}</p>
                </div>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Bottom tricolor stripe */}
        <div className="h-1.5 india-stripe" />
      </section>

      {/* ── Portal Cards ─────────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 py-14">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <h2 className="text-3xl font-black text-slate-800 mb-2">Select Your Portal</h2>
          <p className="text-slate-500 text-sm">Choose the portal that matches your role in the system</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PORTALS.map((portal, i) => {
            const isMyRole = role === portal.role;
            const hasOtherRole = role !== ROLE.None && role !== portal.role;
            return (
              <motion.div key={portal.role}
                initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12 }}
                className={`bg-white rounded-3xl border shadow-sm overflow-hidden flex flex-col hover:shadow-lg transition-shadow ${isMyRole ? `ring-2 ${portal.ring}` : 'border-slate-100'}`}
              >
                <div className={`bg-gradient-to-br ${portal.gradient} p-6 text-white relative overflow-hidden`}>
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                  <div className="relative">
                    <p className="text-4xl mb-2">{portal.icon}</p>
                    <h2 className="text-xl font-black">{portal.title}</h2>
                    <p className="text-sm opacity-70 font-medium">{portal.hindi}</p>
                    <p className="text-xs opacity-60 mt-1">{portal.subtitle}</p>
                    <span className={`inline-block mt-3 text-xs font-bold px-3 py-1 rounded-full ${portal.badgeColor}`}>
                      {portal.badge}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex flex-col flex-1 gap-4">
                  <p className="text-sm text-slate-500 leading-relaxed">{portal.desc}</p>
                  <ul className="space-y-2">
                    {portal.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs text-slate-600">
                        <span className="text-green-500 mt-0.5 flex-shrink-0">✓</span>{f}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto pt-2">
                    {isMyRole ? (
                      <button onClick={() => navigate(portal.path)}
                        className={`w-full py-3 rounded-xl text-white text-sm font-bold shadow hover:shadow-md transition-all bg-gradient-to-r ${portal.gradient}`}>
                        Enter Portal →
                      </button>
                    ) : hasOtherRole ? (
                      <button disabled className="w-full py-3 rounded-xl bg-slate-100 text-slate-400 text-sm font-medium cursor-not-allowed">
                        Different role assigned
                      </button>
                    ) : (
                      <button onClick={() => handleEnter(portal)}
                        className={`w-full py-3 rounded-xl border-2 text-sm font-bold transition-all hover:shadow-sm bg-gradient-to-r ${portal.gradient} text-white`}>
                        {portal.selfRegister ? '📝 Register & Enter →' : '🔐 Request Access →'}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-br from-orange-50 to-amber-50 border-y border-orange-100 py-14">
        <div className="max-w-7xl mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
            <h2 className="text-3xl font-black text-slate-800 mb-2">How It Works</h2>
            <p className="text-slate-500 text-sm">A transparent 4-step process powered by Ethereum blockchain</p>
          </motion.div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', icon: '🔗', title: 'Connect Wallet', desc: 'Link your MetaMask wallet to authenticate securely on the Ethereum network.', color: 'bg-orange-100 text-orange-600' },
              { step: '02', icon: '📋', title: 'Register Identity', desc: 'Submit personal details — name, country, DOB, gender — stored immutably on-chain.', color: 'bg-blue-100 text-blue-700' },
              { step: '03', icon: '🏛️', title: 'Government Verification', desc: 'MHA officials verify identity and documents, approve aid requests, assign NGOs.', color: 'bg-violet-100 text-violet-700' },
              { step: '04', icon: '🤝', title: 'NGO Aid Delivery', desc: 'Assigned NGOs fulfill requests and log every aid delivery permanently on blockchain.', color: 'bg-green-100 text-green-700' },
            ].map(({ step, icon, title, desc, color }, i) => (
              <motion.div key={step} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="bg-white rounded-2xl border border-orange-100 shadow-sm p-5"
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className={`text-xs font-black px-2 py-1 rounded-full ${color}`}>{step}</span>
                  <span className="text-2xl">{icon}</span>
                </div>
                <h3 className="font-bold text-slate-800 text-sm mb-1">{title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why Blockchain ───────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
            <h2 className="text-3xl font-black text-slate-800 mb-4">
              Why Blockchain for<br />
              <span className="text-orange-500">Refugee Management?</span>
            </h2>
            <p className="text-slate-500 text-sm leading-relaxed mb-6">
              Traditional refugee databases are centralized, vulnerable to tampering, and often
              inaccessible across state and national borders. India hosts over 2 million migrants
              and refugees — managing their identities and aid requires a system that is
              transparent, permanent, and accessible from anywhere.
            </p>
            <div className="space-y-3">
              {[
                { icon: '🔒', title: 'Tamper-Proof Records', desc: 'Once stored on Ethereum, no record can be altered or deleted — ever.' },
                { icon: '🌐', title: 'Cross-Border Accessibility', desc: 'Verify identity from any state or country with just a wallet address.' },
                { icon: '⚡', title: 'Instant Verification', desc: 'QR-based identity verification in under 3 seconds.' },
                { icon: '📊', title: 'Full Audit Trail', desc: 'Every action — registration, verification, aid — is logged permanently.' },
              ].map(({ icon, title, desc }) => (
                <div key={title} className="flex items-start gap-3 bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <span className="text-xl flex-shrink-0">{icon}</span>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="space-y-4">
            {/* Impact numbers */}
            <div className="bg-gradient-to-br from-blue-900 to-indigo-900 rounded-3xl p-6 text-white">
              <h3 className="font-bold text-blue-200 text-sm mb-4">🇮🇳 India Refugee Context</h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  ['~200K', 'Tibetan refugees (since 1959)'],
                  ['~100K', 'Sri Lankan Tamil refugees'],
                  ['~40K', 'Rohingya refugees'],
                  ['~20K', 'Afghan refugees'],
                ].map(([val, label]) => (
                  <div key={label} className="bg-white/10 rounded-xl p-3">
                    <p className="text-xl font-black text-orange-400">{val}</p>
                    <p className="text-xs text-blue-200 mt-0.5 leading-snug">{label}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-blue-300 mt-4 leading-relaxed">
                Source: UNHCR India 2024 Report. India is not a signatory to the 1951 Refugee Convention
                but has a long tradition of providing asylum under domestic law.
              </p>
            </div>

            {/* Key benefits */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl border border-green-100 p-5">
              <h3 className="font-bold text-slate-700 text-sm mb-3">✅ System Benefits</h3>
              <ul className="space-y-2">
                {[
                  'Eliminates duplicate registrations across states',
                  'Prevents aid fraud with immutable on-chain records',
                  'Enables NGOs to coordinate without duplication',
                  'Provides government with real-time compliance data',
                  'Empowers refugees with portable digital identity',
                ].map((b) => (
                  <li key={b} className="flex items-start gap-2 text-xs text-slate-600">
                    <span className="text-green-500 flex-shrink-0 mt-0.5">✓</span>{b}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Partner NGOs ─────────────────────────────────────────────────── */}
      <section className="bg-slate-50 border-y border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-8">
            <h2 className="text-2xl font-black text-slate-800 mb-1">Partner Organizations</h2>
            <p className="text-slate-500 text-sm">Working together to support migrants and refugees across India</p>
          </motion.div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {PARTNERS.map(({ name, logo, desc }) => (
              <motion.div key={name} initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center hover:shadow-md transition-shadow"
              >
                <p className="text-3xl mb-2">{logo}</p>
                <p className="font-bold text-slate-800 text-xs">{name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Roadmap ──────────────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 py-14">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
          <h2 className="text-3xl font-black text-slate-800 mb-2">Implementation Roadmap</h2>
          <p className="text-slate-500 text-sm">Phased rollout under Digital India & Smart Cities Mission</p>
        </motion.div>
        <div className="relative">
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-orange-200 -translate-x-1/2 hidden sm:block" />
          <div className="space-y-6">
            {TIMELINE.map(({ year, event }, i) => (
              <motion.div key={year} initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                className={`flex items-center gap-4 ${i % 2 === 0 ? 'sm:flex-row' : 'sm:flex-row-reverse'}`}
              >
                <div className={`flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-4 ${i % 2 === 0 ? 'sm:text-right' : 'sm:text-left'}`}>
                  <p className="font-black text-orange-500 text-sm">{year}</p>
                  <p className="text-slate-700 text-sm mt-0.5">{event}</p>
                </div>
                <div className="w-4 h-4 rounded-full bg-orange-500 border-4 border-orange-100 flex-shrink-0 z-10 hidden sm:block" />
                <div className="flex-1 hidden sm:block" />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500 py-14">
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="text-4xl mb-4">🇮🇳</p>
            <h2 className="text-3xl font-black mb-3">सबका साथ, सबका विकास</h2>
            <p className="text-orange-100 text-sm mb-6 max-w-xl mx-auto leading-relaxed">
              "Together with all, development for all" — India's commitment to inclusive growth
              extends to every migrant and refugee on Indian soil. This system ensures no one
              is left behind.
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <div className="bg-white/20 rounded-xl px-5 py-3">
                <p className="font-bold">Ministry of Home Affairs</p>
                <p className="text-orange-100 text-xs">Nodal Ministry</p>
              </div>
              <div className="bg-white/20 rounded-xl px-5 py-3">
                <p className="font-bold">UNHCR India</p>
                <p className="text-orange-100 text-xs">UN Partner Agency</p>
              </div>
              <div className="bg-white/20 rounded-xl px-5 py-3">
                <p className="font-bold">Digital India</p>
                <p className="text-orange-100 text-xs">Technology Initiative</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="bg-blue-900 text-white py-10">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-8">
            <div>
              <p className="font-black text-orange-400 mb-2">RefugeeAid India</p>
              <p className="text-xs text-blue-300 leading-relaxed">
                A Digital India initiative for transparent, blockchain-based identity and
                humanitarian aid management for migrants and refugees.
              </p>
            </div>
            <div>
              <p className="font-bold text-sm mb-2">Quick Links</p>
              <ul className="space-y-1 text-xs text-blue-300">
                <li>Ministry of Home Affairs</li>
                <li>UNHCR India</li>
                <li>National Human Rights Commission</li>
                <li>Foreigners Regional Registration Office</li>
              </ul>
            </div>
            <div>
              <p className="font-bold text-sm mb-2">Contact</p>
              <ul className="space-y-1 text-xs text-blue-300">
                <li>📞 1800-11-1363 (Toll Free)</li>
                <li>✉️ mha-foreigners@gov.in</li>
                <li>🏛️ North Block, New Delhi - 110001</li>
                <li>🕐 Mon–Fri: 9:00 AM – 5:30 PM IST</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-blue-800 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <p className="text-xs text-blue-400">© 2025 Government of India — Ministry of Home Affairs. All rights reserved.</p>
            <p className="text-xs text-blue-400">Built on Ethereum Blockchain · Powered by Digital India</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
