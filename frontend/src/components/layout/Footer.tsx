import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer
      id="app-footer"
      className="border-t border-[#E2E8F0] px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center text-xs text-[#64748b] mt-auto shrink-0 gap-2 bg-white"
    >
      <p className="text-center sm:text-left">
        AI supports decisions. People remain responsible for final action.
      </p>
      <div className="flex items-center gap-5">
        <a
          href="#legal"
          onClick={(e) => { e.preventDefault(); alert('Road Ops Governance: All algorithmic recommendations require manual operator verification before field work orders are issued.'); }}
          className="hover:text-[#0F172A] transition-colors"
        >
          Legal
        </a>
        <a
          href="#privacy"
          onClick={(e) => { e.preventDefault(); alert('Privacy: Camera feeds undergo automated anonymization at edge nodes prior to cloud telemetry ingestion.'); }}
          className="hover:text-[#0F172A] transition-colors"
        >
          Privacy
        </a>
        <a
          href="#terms"
          onClick={(e) => { e.preventDefault(); alert('Terms: SLA targets priority response times within 2 hours for high-risk highway hazards.'); }}
          className="hover:text-[#0F172A] transition-colors"
        >
          Terms
        </a>
      </div>
    </footer>
  );
};
