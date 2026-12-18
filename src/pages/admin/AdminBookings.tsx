import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Filter,
  Users,
  XCircle,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { StatusBadge } from '../../components/StatusBadge';
import type { BookingStatus } from '../../types/campus';

const STATUS_TABS: Array<'All' | BookingStatus> = [
  'All',
  'Pending',
  'Approved',
  'Rejected',
];

export const AdminBookings: React.FC = () => {
  const { state, updateBookingStatus } = useCampus();
  const [filter, setFilter] = useState<'All' | BookingStatus>('All');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    return state.bookings.filter(
      (b) => filter === 'All' || b.status === filter
    );
  }, [state.bookings, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-[#0B1E3B]">
            Facility Booking Approvals
          </h2>
          <p className="text-xs text-slate-500">
            Review smart space reservations and notify students in real time
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
          <Filter className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                filter === tab
                  ? 'bg-[#0B1E3B] text-cyan-300'
                  : 'text-slate-600 hover:text-[#0B1E3B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No facility bookings match this filter.
          </div>
        ) : (
          filtered.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-cyan-700">
                      {b.id}
                    </span>
                    <StatusBadge label={b.status} />
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {b.department}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[#0B1E3B]">
                    {b.facilityName}
                  </h3>
                  <p className="text-sm text-slate-600">{b.purpose}</p>

                  <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-500">
                    <span>
                      Requested by{' '}
                      <strong className="text-slate-700">{b.userName}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-cyan-600" />
                      {b.date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-cyan-600" />
                      {b.timeSlot}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-cyan-600" />
                      {b.attendees} attendees
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:items-end">
                  <div className="flex flex-wrap gap-2">
                    {b.status !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateBookingStatus(b.id, 'Approved', notes[b.id])
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve
                      </button>
                    )}
                    {b.status !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateBookingStatus(b.id, 'Rejected', notes[b.id])
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={notes[b.id] ?? ''}
                    onChange={(e) =>
                      setNotes((prev) => ({ ...prev, [b.id]: e.target.value }))
                    }
                    placeholder="Optional approval/rejection note..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs outline-none focus:border-cyan-500 focus:bg-white sm:w-64"
                  />
                </div>
              </div>

              {b.adminNote && (
                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
                  <strong className="text-[#0B1E3B]">Current Note:</strong>{' '}
                  {b.adminNote}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
