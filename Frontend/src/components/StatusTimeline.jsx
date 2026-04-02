import { motion } from 'framer-motion';

const STEPS = [
  { key: 'registered', label: 'Registered', icon: '📋', desc: 'Profile added to blockchain' },
  { key: 'verified',   label: 'Gov. Verified', icon: '✅', desc: 'Identity verified by MHA' },
  { key: 'requested',  label: 'Aid Requested', icon: '📤', desc: 'Aid request submitted' },
  { key: 'approved',   label: 'Approved', icon: '🏛️', desc: 'Request approved by government' },
  { key: 'fulfilled',  label: 'Fulfilled', icon: '🤝', desc: 'Aid delivered by NGO' },
];

/**
 * Props:
 *   refugee: { exists, govVerified }
 *   requests: array of request objects with status field
 */
export default function StatusTimeline({ refugee, requests = [] }) {
  const hasRequest  = requests.length > 0;
  const hasApproved = requests.some(r => r.status === 'Approved' || r.status === 'Fulfilled');
  const hasFulfilled = requests.some(r => r.status === 'Fulfilled');

  const activeSteps = {
    registered: !!refugee?.exists,
    verified:   !!refugee?.govVerified,
    requested:  hasRequest,
    approved:   hasApproved,
    fulfilled:  hasFulfilled,
  };

  const activeIndex = STEPS.reduce((last, step, i) => activeSteps[step.key] ? i : last, -1);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
      <h3 className="font-bold text-slate-700 text-sm mb-4">📊 Status Timeline</h3>
      <div className="relative">
        {/* Connector line */}
        <div className="absolute top-5 left-5 right-5 h-0.5 bg-slate-100" />
        <div
          className="absolute top-5 left-5 h-0.5 bg-gradient-to-r from-orange-400 to-green-500 transition-all duration-700"
          style={{ width: activeIndex >= 0 ? `${(activeIndex / (STEPS.length - 1)) * 100}%` : '0%' }}
        />

        <div className="relative flex justify-between">
          {STEPS.map((step, i) => {
            const done = activeSteps[step.key];
            const current = i === activeIndex + 1 && !done;
            return (
              <motion.div key={step.key}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className="flex flex-col items-center gap-1.5 flex-1"
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg border-2 transition-all duration-300 z-10 ${
                  done    ? 'bg-green-50 border-green-400 shadow-sm' :
                  current ? 'bg-orange-50 border-orange-400 animate-pulse' :
                            'bg-slate-50 border-slate-200'
                }`}>
                  {step.icon}
                </div>
                <p className={`text-xs font-semibold text-center leading-tight ${done ? 'text-green-700' : current ? 'text-orange-600' : 'text-slate-400'}`}>
                  {step.label}
                </p>
                <p className="text-xs text-slate-400 text-center leading-tight hidden sm:block">{step.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Status summary */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
        <p className="text-xs text-slate-500">
          {hasFulfilled ? '🎉 Aid successfully delivered' :
           hasApproved  ? '⏳ Awaiting NGO fulfillment' :
           hasRequest   ? '🏛️ Awaiting government review' :
           refugee?.govVerified ? '📤 Ready to submit aid requests' :
           refugee?.exists ? '⏳ Awaiting government verification' :
           '📋 Not yet registered'}
        </p>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
          hasFulfilled ? 'bg-green-50 text-green-700' :
          hasApproved  ? 'bg-blue-50 text-blue-700' :
          hasRequest   ? 'bg-amber-50 text-amber-700' :
          'bg-slate-50 text-slate-500'
        }`}>
          Step {Math.min(activeIndex + 1, STEPS.length)} / {STEPS.length}
        </span>
      </div>
    </div>
  );
}
