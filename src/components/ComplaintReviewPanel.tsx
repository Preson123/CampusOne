import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Filter,
  MapPin,
  MessageSquare,
  Search,
  UserPlus,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { StatusBadge } from './StatusBadge';
import type { Complaint, ComplaintStatus } from '../types/campus';

const STATUS_OPTIONS: ComplaintStatus[] = ['Pending', 'In Review', 'Resolved'];

const OPS_TEAMS = [
  'IT Network Ops',
  'Facilities Maintenance',
  'Hostel Warden',
  'Library Operations',
  'Campus Security',
  'Academic Affairs Desk',
];

export const ComplaintReviewPanel: React.FC<{
  title: string;
  subtitle: string;
}> = ({ title, subtitle }) => {
  const { state, assignComplaint, updateComplaintStatus } = useCampus();
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [assigneeDrafts, setAssigneeDrafts] = useState<Record<string, string>>(
    {}
  );

  const assigneeOptions = useMemo(() => {
    const facultyNames = state.faculty.map((f) => f.name);
    return [...OPS_TEAMS, ...facultyNames];
  }, [state.faculty]);

  const categories = useMemo(
    () => Array.from(new Set(state.complaints.map((c) => c.category))),
    [state.complaints]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.complaints.filter((c) => {
      const matchesStatus =
        statusFilter === 'All' || c.status === statusFilter;
      const matchesCat =
        categoryFilter === 'All' || c.category === categoryFilter;
      const matchesQuery =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.studentName.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        (c.assignedTo ?? '').toLowerCase().includes(q);
      return matchesStatus && matchesCat && matchesQuery;
    });
  }, [state.complaints, statusFilter, categoryFilter, search]);

  const openNoteEditor = (c: Complaint) => {
    setActiveNoteId(c.id);
    setNoteDraft(c.adminNote ?? '');
  };

  const handleAction = (
    complaintId: string,
    nextStatus: ComplaintStatus,
    note?: string
  ) => {
    updateComplaintStatus(complaintId, nextStatus, note);
    setActiveNoteId(null);
    setNoteDraft('');
  };

  const handleAssign = (c: Complaint) => {
    const chosen = assigneeDrafts[c.id] || c.assignedTo || assigneeOptions[0];
    if (!chosen) return;
    assignComplaint(c.id, chosen);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-[#0B1E3B]">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket, student, assignee..."
              className="rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-cyan-500 focus:bg-white"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-cyan-500"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <Filter className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
            {['All', ...STATUS_OPTIONS].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  statusFilter === s
                    ? 'bg-[#0B1E3B] text-cyan-300'
                    : 'text-slate-600 hover:text-[#0B1E3B]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No complaints match the current filter.
          </div>
        ) : (
          filtered.map((c) => {
            const isEditing = activeNoteId === c.id;
            const currentAssigneeSelection =
              assigneeDrafts[c.id] ?? c.assignedTo ?? assigneeOptions[0];
            return (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-cyan-200"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-cyan-700">
                        {c.id}
                      </span>
                      <StatusBadge label={c.category} tone="navy" />
                      <StatusBadge label={c.priority} />
                      <StatusBadge label={c.status} />
                      {c.assignedTo && (
                        <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-800 ring-1 ring-cyan-200">
                          Assigned: {c.assignedTo}
                        </span>
                      )}
                    </div>
                    <h3 className="pt-1 text-base font-bold text-[#0B1E3B]">
                      {c.title}
                    </h3>
                    <p className="text-sm text-slate-600">{c.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {c.status !== 'In Review' && c.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => handleAction(c.id, 'In Review')}
                        className="rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-100"
                      >
                        Mark In Review
                      </button>
                    )}
                    {c.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() =>
                          handleAction(
                            c.id,
                            'Resolved',
                            c.adminNote || 'Issue verified and resolved.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openNoteEditor(c)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Update Note
                    </button>
                  </div>
                </div>

                {/* Assignment Bar */}
                {c.status !== 'Resolved' && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <UserPlus className="h-3.5 w-3.5 text-cyan-600" />
                      Assign Handler:
                    </span>
                    <select
                      value={currentAssigneeSelection}
                      onChange={(e) =>
                        setAssigneeDrafts((prev) => ({
                          ...prev,
                          [c.id]: e.target.value,
                        }))
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#0B1E3B] outline-none focus:border-cyan-500"
                    >
                      {assigneeOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleAssign(c)}
                      className="rounded-lg bg-[#0B1E3B] px-3 py-1 text-xs font-semibold text-cyan-300 hover:bg-[#132E57]"
                    >
                      {c.assignedTo ? 'Reassign' : 'Assign'}
                    </button>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>
                    Reported by{' '}
                    <strong className="text-slate-700">{c.studentName}</strong> (
                    {c.department})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {c.location}
                  </span>
                  <span>Updated: {c.updatedAt}</span>
                </div>

                {c.adminNote && !isEditing && (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                    <strong className="text-[#0B1E3B]">
                      Resolution Note ({c.reviewedBy ?? 'Staff'}):
                    </strong>{' '}
                    {c.adminNote}
                  </div>
                )}

                {isEditing && (
                  <div className="mt-3 space-y-2.5 rounded-xl border border-cyan-200 bg-cyan-50/40 p-3.5">
                    <textarea
                      rows={2}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Add resolution summary or inspection update..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs outline-none focus:border-cyan-500"
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveNoteId(null)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(c.id, 'In Review', noteDraft)}
                        className="rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700"
                      >
                        Save as In Review
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(c.id, 'Resolved', noteDraft)}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Save & Resolve
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
