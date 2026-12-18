import React from 'react';

type BadgeTone =
  | 'cyan'
  | 'navy'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'slate';

const TONE_CLASSES: Record<BadgeTone, string> = {
  cyan: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  navy: 'bg-[#0B1E3B]/10 text-[#0B1E3B] border-[#0B1E3B]/20',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function getToneForValue(value: string): BadgeTone {
  switch (value) {
    case 'Resolved':
    case 'Approved':
    case 'present':
    case 'Present':
    case 'Low':
      return 'emerald';
    case 'In Review':
    case 'late':
    case 'Late':
    case 'Medium':
    case 'Academic':
    case 'Event':
      return 'cyan';
    case 'Pending':
    case 'Facility':
      return 'amber';
    case 'Rejected':
    case 'absent':
    case 'Absent':
    case 'High':
    case 'Urgent':
      return 'rose';
    default:
      return 'slate';
  }
}

export const StatusBadge: React.FC<{
  label: string;
  tone?: BadgeTone;
}> = ({ label, tone }) => {
  const resolvedTone = tone ?? getToneForValue(label);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${TONE_CLASSES[resolvedTone]}`}
    >
      {label}
    </span>
  );
};
