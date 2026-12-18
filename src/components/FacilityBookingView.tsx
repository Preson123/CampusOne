import React, { useMemo, useState } from 'react';
import {
  Building,
  Calendar,
  CalendarCheck,
  Clock,
  Lock,
  MapPin,
  Trash2,
  Users,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { getTodayISO } from '../services/campusStorage';
import { StatusBadge } from './StatusBadge';
import type { BookingStatus } from '../types/campus';

interface BookingFormErrors {
  date?: string;
  timeSlot?: string;
  attendees?: string;
  purpose?: string;
}

const BOOKING_FILTERS: Array<'All' | BookingStatus> = [
  'All',
  'Pending',
  'Approved',
  'Rejected',
];

export const FacilityBookingView: React.FC = () => {
  const { state, currentUser, submitBooking, cancelMyBooking, addToast } =
    useCampus();

  const [selectedFacilityId, setSelectedFacilityId] = useState(
    state.facilities[0]?.id ?? ''
  );
  const [date, setDate] = useState(getTodayISO());
  const selectedFacility = useMemo(
    () =>
      state.facilities.find((f) => f.id === selectedFacilityId) ??
      state.facilities[0],
    [state.facilities, selectedFacilityId]
  );

  const [timeSlot, setTimeSlot] = useState(
    selectedFacility?.availableSlots[0] ?? ''
  );
  const [purpose, setPurpose] = useState('');
  const [attendees, setAttendees] = useState<string>('10');
  const [errors, setErrors] = useState<BookingFormErrors>({});
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');

  const handleSelectFacility = (id: string) => {
    setSelectedFacilityId(id);
    const fac = state.facilities.find((f) => f.id === id);
    if (fac && fac.availableSlots.length > 0) {
      setTimeSlot(fac.availableSlots[0]);
    }
    setErrors({});
  };

  const approvedSlotsForDate = useMemo(() => {
    return new Set(
      state.bookings
        .filter(
          (b) =>
            b.facilityId === selectedFacility?.id &&
            b.date === date &&
            b.status === 'Approved'
        )
        .map((b) => b.timeSlot)
    );
  }, [state.bookings, selectedFacility?.id, date]);

  const myBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.userId === currentUser.id)
      .filter((b) => statusFilter === 'All' || b.status === statusFilter);
  }, [state.bookings, currentUser.id, statusFilter]);

  const allMyBookingsCount = useMemo(
    () => state.bookings.filter((b) => b.userId === currentUser.id).length,
    [state.bookings, currentUser.id]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFacility) return;

    const today = getTodayISO();
    const nextErrors: BookingFormErrors = {};
    const parsedAttendees = Number(attendees);

    if (!date) {
      nextErrors.date = 'Select a booking date.';
    } else if (date < today) {
      nextErrors.date = 'Date cannot be in the past.';
    }

    if (!timeSlot) {
      nextErrors.timeSlot = 'Select an available time slot.';
    } else if (approvedSlotsForDate.has(timeSlot)) {
      nextErrors.timeSlot = 'This slot is already booked. Pick another slot.';
    }

    if (!attendees.trim() || !Number.isInteger(parsedAttendees) || parsedAttendees < 1) {
      nextErrors.attendees = 'Enter a whole number of at least 1 attendee.';
    } else if (parsedAttendees > selectedFacility.capacity) {
      nextErrors.attendees = `Exceeds max capacity (${selectedFacility.capacity} seats).`;
    }

    const trimmedPurpose = purpose.trim();
    if (trimmedPurpose.length < 5) {
      nextErrors.purpose = 'Purpose must be at least 5 characters.';
    } else if (trimmedPurpose.length > 200) {
      nextErrors.purpose = 'Purpose must be 200 characters or fewer.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      addToast({
        title: 'Please check booking form fields',
        variant: 'warning',
      });
      return;
    }

    const res = submitBooking({
      facilityId: selectedFacility.id,
      date,
      timeSlot,
      purpose: trimmedPurpose,
      attendees: parsedAttendees,
    });

    if (!res.ok) {
      addToast({
        title: 'Booking Request Rejected',
        description: res.error,
        variant: 'error',
      });
      return;
    }

    setPurpose('');
    setErrors({});
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Facility Catalog & Booking Form */}
      <div className="space-y-6 lg:col-span-7">
        {/* Governance Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyan-200 bg-cyan-50/70 px-4 py-3 text-xs text-[#0B1E3B]">
          <span className="inline-flex items-center gap-2 font-semibold">
            <Lock className="h-4 w-4 text-cyan-700" />
            All student facility bookings start as <strong>Pending</strong> and require Campus Admin approval.
          </span>
          <StatusBadge label="Admin Approval Flow" tone="navy" />
        </div>

        {/* Facility Cards */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-[#0B1E3B]">
            1. Select Smart Campus Facility
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Choose an auditorium, compute lab, seminar hall, or study pod.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {state.facilities.map((fac) => {
              const active = fac.id === selectedFacility?.id;
              return (
                <button
                  key={fac.id}
                  type="button"
                  onClick={() => handleSelectFacility(fac.id)}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                    active
                      ? 'border-cyan-500 bg-cyan-50/50 ring-2 ring-cyan-500/20'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="rounded-lg bg-[#0B1E3B] px-2 py-0.5 text-[10px] font-bold text-cyan-300 uppercase">
                      {fac.type}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <Users className="h-3.5 w-3.5 text-cyan-600" />
                      {fac.capacity}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm font-bold text-[#0B1E3B]">
                    {fac.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3 w-3" />
                    {fac.location}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {fac.amenities.slice(0, 3).map((am) => (
                      <span
                        key={am}
                        className="rounded-md bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200"
                      >
                        {am}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Booking Details Form */}
        {selectedFacility && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0B1E3B]">
                  2. Schedule & Request Approval
                </h2>
                <p className="text-xs text-slate-500">
                  Booking for{' '}
                  <strong className="text-[#0B1E3B]">
                    {selectedFacility.name}
                  </strong>{' '}
                  (Max {selectedFacility.capacity} seats)
                </p>
              </div>
              <Building className="h-5 w-5 text-cyan-600" />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="booking-date"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <Calendar className="h-3.5 w-3.5 text-cyan-600" />
                  Date *
                </label>
                <input
                  id="booking-date"
                  type="date"
                  min={getTodayISO()}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (errors.date) setErrors((p) => ({ ...p, date: undefined }));
                  }}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                    errors.date
                      ? 'border-rose-400 bg-rose-50/30'
                      : 'border-slate-200 focus:border-cyan-500'
                  }`}
                />
                {errors.date && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {errors.date}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="booking-attendees"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <Users className="h-3.5 w-3.5 text-cyan-600" />
                  Expected Attendees *
                </label>
                <input
                  id="booking-attendees"
                  type="number"
                  min={1}
                  max={selectedFacility.capacity}
                  value={attendees}
                  onChange={(e) => {
                    setAttendees(e.target.value);
                    if (errors.attendees)
                      setErrors((p) => ({ ...p, attendees: undefined }));
                  }}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                    errors.attendees
                      ? 'border-rose-400 bg-rose-50/30'
                      : 'border-slate-200 focus:border-cyan-500'
                  }`}
                />
                {errors.attendees && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {errors.attendees}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Clock className="h-3.5 w-3.5 text-cyan-600" />
                Available Time Slots for {date || 'selected date'} *
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                {selectedFacility.availableSlots.map((slot) => {
                  const isBooked = approvedSlotsForDate.has(slot);
                  const isSelected = timeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={isBooked}
                      onClick={() => {
                        setTimeSlot(slot);
                        if (errors.timeSlot)
                          setErrors((p) => ({ ...p, timeSlot: undefined }));
                      }}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                        isBooked
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                          : isSelected
                            ? 'border-cyan-500 bg-[#0B1E3B] text-cyan-300'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-cyan-300'
                      }`}
                    >
                      <span>{slot}</span>
                      {isBooked && (
                        <span className="text-[10px] font-bold text-rose-500 no-underline">
                          Booked
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {errors.timeSlot && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.timeSlot}
                </p>
              )}
            </div>

            <div className="mt-4">
              <label
                htmlFor="booking-purpose"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Event / Academic Purpose *
              </label>
              <input
                id="booking-purpose"
                type="text"
                value={purpose}
                onChange={(e) => {
                  setPurpose(e.target.value);
                  if (errors.purpose)
                    setErrors((p) => ({ ...p, purpose: undefined }));
                }}
                placeholder="e.g., Robotics Team Sprint / Club Workshop"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                  errors.purpose
                    ? 'border-rose-400 bg-rose-50/30'
                    : 'border-slate-200 focus:border-cyan-500'
                }`}
              />
              {errors.purpose && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.purpose}
                </p>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B1E3B] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#132E57]"
              >
                <CalendarCheck className="h-4 w-4 text-cyan-400" />
                Submit Booking Request
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Right: Booking Requests Tracker */}
      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0B1E3B]">
                My Facility Requests
              </h2>
              <p className="text-xs text-slate-500">
                Live approval status synced with Campus Admin
              </p>
            </div>
            <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-bold text-cyan-700">
              {allMyBookingsCount} Total
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {BOOKING_FILTERS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`flex-1 rounded-lg px-2 py-1 text-xs font-semibold transition ${
                  statusFilter === s
                    ? 'bg-[#0B1E3B] text-cyan-300'
                    : 'text-slate-600 hover:text-[#0B1E3B]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            {myBookings.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                {allMyBookingsCount === 0
                  ? 'No facility requests submitted yet.'
                  : 'No booking requests match this status filter.'}
              </p>
            ) : (
              myBookings.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold text-cyan-700">
                        {b.id}
                      </p>
                      <h3 className="text-sm font-bold text-[#0B1E3B]">
                        {b.facilityName}
                      </h3>
                    </div>
                    <StatusBadge label={b.status} />
                  </div>

                  <p className="mt-1.5 text-xs text-slate-600">{b.purpose}</p>

                  <div className="mt-3 flex flex-wrap gap-3 text-[11px] font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {b.date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {b.timeSlot}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {b.attendees} seats
                    </span>
                  </div>

                  {b.adminNote && (
                    <p className="mt-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-600">
                      <strong className="text-[#0B1E3B]">Admin Note:</strong>{' '}
                      {b.adminNote}
                    </p>
                  )}

                  {b.status === 'Pending' && (
                    <div className="mt-3 flex justify-end border-t border-slate-200/70 pt-2.5">
                      <button
                        type="button"
                        onClick={() => cancelMyBooking(b.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        Withdraw Request
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
