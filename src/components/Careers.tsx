import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import BackButton from './BackButton';
import { CareerRoleRecord, fetchCareers } from '../services/apiClient';

interface CareersProps {
  onBack: () => void;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info' | 'lock') => void;
}

const DEFAULT_ROLES: CareerRoleRecord[] = [
  {
    id: 'senior-rn',
    title: 'Senior React Native Engineer',
    department: 'Engineering',
    location: 'Remote (South Africa)',
    employment_type: 'Full-time',
    summary:
      'Build ultra-low-latency live auction feeds, camera streaming controls, and real-time bidding experiences for mobile collectors.',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'creator-partnerships',
    title: 'Head of Creator Partnerships',
    department: 'Growth & Community',
    location: 'Remote / Johannesburg & Cape Town',
    employment_type: 'Full-time',
    summary:
      'Recruit, onboard, and support South Africa’s top collectors, independent designers, sneaker curators, and specialty dealers.',
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'trust-safety',
    title: 'Trust & Safety Specialist',
    department: 'Operations & Escrow',
    location: 'Remote (South Africa)',
    employment_type: 'Full-time',
    summary:
      'Oversee seller KYC verification, authenticity reviews, and fair ZAR escrow mediation to protect buyers and sellers alike.',
    is_active: true,
    sort_order: 3,
  },
];

export default function Careers({ onBack, onShowToast }: CareersProps) {
  const [roles, setRoles] = useState<CareerRoleRecord[]>(DEFAULT_ROLES);
  const [loading, setLoading] = useState(true);
  const [alertRole, setAlertRole] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchCareers().then((res) => {
      if (!mounted) return;
      if (res.tableReady) {
        setRoles(res.roles);
      } else if (res.roles.length > 0) {
        setRoles(res.roles);
      }
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleApply = (role: CareerRoleRecord) => {
    if (role.apply_url && /^https?:\/\//i.test(role.apply_url.trim())) {
      const a = document.createElement('a');
      a.href = role.apply_url.trim();
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      return;
    }
    setAlertRole(role.title);
    onShowToast?.('Application portal coming soon!', 'info');
  };

  return (
    <div className="min-h-full bg-white text-black">
      {/* Clean Monochrome Page Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-neutral-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <BackButton onClick={onBack} />
          <span className="text-xs font-semibold tracking-wide text-neutral-500 whitespace-nowrap">
            Careers
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Header & Intro */}
        <section className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black">
            Build the Future of Live Commerce.
          </h1>
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-2xl">
            We are a remote-first team of builders, designers, and collectors.
          </p>
        </section>

        {/* Monochrome In-App Alert Banner when Apply Now is clicked */}
        {alertRole && (
          <div
            role="alert"
            className="p-4 sm:p-5 rounded-xl bg-black text-white flex items-start justify-between gap-4"
          >
            <div className="space-y-1">
              <p className="text-sm font-bold">Application portal coming soon!</p>
              <p className="text-xs sm:text-sm text-neutral-300">
                Role selected: {alertRole}. In the meantime, feel free to reach out at careers@blaka.co.za.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAlertRole(null)}
              aria-label="Dismiss notice"
              className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-300 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Open Roles */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <h2 className="text-lg font-bold text-black">Open Roles</h2>
            <span className="text-xs font-medium text-neutral-500 tabular-nums">
              {loading ? 'Loading...' : `${roles.length} ${roles.length === 1 ? 'position' : 'positions'}`}
            </span>
          </div>

          {roles.length === 0 ? (
            <div className="p-6 rounded-xl bg-neutral-100 border border-neutral-200 text-sm text-neutral-600">
              There are currently no open positions listed. Send your CV anytime to careers@blaka.co.za.
            </div>
          ) : (
            <div className="space-y-4">
              {roles.map((job) => (
                <article
                  key={job.id}
                  className="p-5 sm:p-6 rounded-xl bg-white border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500">
                      <span>{job.department}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.employment_type}</span>
                    </div>
                    <h3 className="text-lg font-bold text-black">{job.title}</h3>
                    <p className="text-sm text-neutral-600 leading-relaxed max-w-xl">
                      {job.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleApply(job)}
                    className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-lg bg-black hover:bg-neutral-800 active:bg-neutral-900 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Apply Now
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
