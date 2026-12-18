import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  ImagePlus,
  MapPin,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { categorizeComplaintText } from '../../services/aiAssistant';
import { StatusBadge } from '../../components/StatusBadge';
import type {
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
} from '../../types/campus';

const CATEGORIES: ComplaintCategory[] = [
  'IT & Wi-Fi',
  'Hostel & Housing',
  'Academics',
  'Infrastructure',
  'Library',
  'Security',
  'Other',
];

const PRIORITIES: ComplaintPriority[] = ['Low', 'Medium', 'High'];
const STATUS_FILTERS: Array<'All' | ComplaintStatus> = [
  'All',
  'Pending',
  'In Review',
  'Resolved',
];

const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

interface FormErrors {
  title?: string;
  description?: string;
  location?: string;
  image?: string;
}

export const StudentComplaints: React.FC = () => {
  const { state, currentUser, submitComplaint, addToast } = useCampus();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('IT & Wi-Fi');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [location, setLocation] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [imageName, setImageName] = useState<string | undefined>(undefined);
  const [aiSuggestionNote, setAiSuggestionNote] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [search, setSearch] = useState('');
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const myComplaints = useMemo(
    () => state.complaints.filter((c) => c.studentId === currentUser.id),
    [state.complaints, currentUser.id]
  );

  const filteredComplaints = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myComplaints.filter((c) => {
      const matchesStatus =
        statusFilter === 'All' || c.status === statusFilter;
      const matchesQuery =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [myComplaints, statusFilter, search]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        image: 'Only PNG, JPG, WEBP, or GIF images are supported.',
      }));
      e.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        image: 'Image size must be 2 MB or smaller.',
      }));
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setImageName(file.name);
        setErrors((prev) => ({ ...prev, image: undefined }));
      }
    };
    reader.onerror = () => {
      setErrors((prev) => ({
        ...prev,
        image: 'Unable to read the selected image file.',
      }));
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageUrl(undefined);
    setImageName(undefined);
    setErrors((prev) => ({ ...prev, image: undefined }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAutoCategorize = () => {
    const combined = `${title} ${description}`.trim();
    if (combined.length < 5) {
      addToast({
        title: 'Enter a brief title or description first',
        variant: 'warning',
      });
      return;
    }
    const result = categorizeComplaintText(combined);
    setCategory(result.category);
    setPriority(result.priority);
    setAiSuggestionNote(
      `AI classified as ${result.category} (${result.priority} priority, ${result.confidence}% confidence).`
    );
    addToast({
      title: 'AI Categorization Applied',
      description: `${result.category} • ${result.priority} Priority`,
      variant: 'info',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    if (title.trim().length < 5) {
      nextErrors.title = 'Enter at least 5 characters for the complaint subject.';
    }
    if (description.trim().length < 10) {
      nextErrors.description =
        'Provide clear issue details (at least 10 characters).';
    }
    if (location.trim().length < 2) {
      nextErrors.location = 'Specify the building, lab, or hostel location.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      addToast({
        title: 'Please fix highlighted form fields',
        variant: 'warning',
      });
      return;
    }

    const res = submitComplaint({
      title,
      description,
      category,
      priority,
      location,
      imageUrl,
      imageName,
    });

    if (!res.ok) {
      addToast({
        title: 'Unable to submit complaint',
        description: res.error,
        variant: 'error',
      });
      return;
    }

    setTitle('');
    setDescription('');
    setLocation('');
    clearImage();
    setAiSuggestionNote(null);
    setErrors({});
  };

  const toggleHistory = (id: string) => {
    setExpandedHistory((prev) => ({
      ...prev,
      [id]: prev[id] === undefined ? false : !prev[id],
    }));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Submit Complaint Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="h-fit rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 lg:col-span-5"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0B1E3B]">
              Submit a Campus Complaint
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Saved centrally and routed to Admin & Faculty review queues.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAutoCategorize}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Categorize
          </button>
        </div>

        {aiSuggestionNote && (
          <div className="mt-3 rounded-xl border border-cyan-200 bg-cyan-50/70 px-3 py-2 text-xs font-medium text-cyan-800">
            {aiSuggestionNote}
          </div>
        )}

        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="complaint-title"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Issue Title *
            </label>
            <input
              id="complaint-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
              }}
              placeholder="e.g., AC unit leaking in Turing Lab 204"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                errors.title
                  ? 'border-rose-400 bg-rose-50/30'
                  : 'border-slate-200 focus:border-cyan-500'
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="complaint-description"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Detailed Description *
            </label>
            <textarea
              id="complaint-description"
              rows={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description)
                  setErrors((p) => ({ ...p, description: undefined }));
              }}
              placeholder="Describe what happened, when it started, and impact..."
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                errors.description
                  ? 'border-rose-400 bg-rose-50/30'
                  : 'border-slate-200 focus:border-cyan-500'
              }`}
            />
            {errors.description && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {errors.description}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="complaint-category"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Category *
              </label>
              <select
                id="complaint-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ComplaintCategory)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="complaint-priority"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Priority *
              </label>
              <select
                id="complaint-priority"
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as ComplaintPriority)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="complaint-location"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Location / Building *
            </label>
            <input
              id="complaint-location"
              type="text"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                if (errors.location)
                  setErrors((p) => ({ ...p, location: undefined }));
              }}
              placeholder="e.g., Turing Block, Floor 2"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none ${
                errors.location
                  ? 'border-rose-400 bg-rose-50/30'
                  : 'border-slate-200 focus:border-cyan-500'
              }`}
            />
            {errors.location && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {errors.location}
              </p>
            )}
          </div>

          {/* Optional Image Attachment */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Supporting Image (Optional)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleImageChange}
              className="hidden"
              id="complaint-image-input"
            />
            {!imageUrl ? (
              <label
                htmlFor="complaint-image-input"
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs font-semibold text-slate-600 transition hover:border-cyan-400 hover:bg-cyan-50/40 hover:text-[#0B1E3B]"
              >
                <ImagePlus className="h-4 w-4 text-cyan-600" />
                <span>Attach Photo Evidence (PNG, JPG, WEBP • max 2 MB)</span>
              </label>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50/40 p-2.5">
                <div className="flex items-center gap-3 overflow-hidden">
                  <img
                    src={imageUrl}
                    alt={imageName ?? 'Complaint preview'}
                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#0B1E3B]">
                      {imageName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Attached to ticket
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            )}
            {errors.image && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {errors.image}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1E3B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#132E57]"
          >
            <Send className="h-4 w-4 text-cyan-400" />
            Submit Complaint Ticket
          </button>
        </div>
      </form>

      {/* Right: Track Complaints with Status History */}
      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0B1E3B]">
                Track My Complaints
              </h2>
              <p className="text-xs text-slate-500">
                Real-time status history & resolution updates from Campus Admin
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#0B1E3B]">
              {myComplaints.length} Tickets
            </span>
          </div>

          {/* Search & Status Filters */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, title, location..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-cyan-500 focus:bg-white"
              />
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {STATUS_FILTERS.map((s) => (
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

          <div className="mt-4 space-y-3">
            {filteredComplaints.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                {myComplaints.length === 0
                  ? 'You haven’t submitted any complaints yet.'
                  : 'No complaints match your current filter.'}
              </p>
            ) : (
              filteredComplaints.map((c) => {
                const history = c.statusHistory ?? [
                  {
                    status: c.status,
                    timestamp: c.updatedAt,
                    updatedBy: c.reviewedBy ?? c.studentName,
                    role: 'student' as const,
                    note: c.adminNote,
                  },
                ];
                const isHistoryOpen = expandedHistory[c.id] ?? true;

                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-cyan-700">
                            {c.id}
                          </span>
                          <StatusBadge label={c.category} tone="navy" />
                          <StatusBadge label={c.priority} />
                        </div>
                        <h3 className="mt-1.5 text-sm font-bold text-[#0B1E3B]">
                          {c.title}
                        </h3>
                      </div>
                      <StatusBadge label={c.status} />
                    </div>

                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {c.description}
                    </p>

                    {c.imageUrl && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              url: c.imageUrl!,
                              title: `${c.id} — ${c.title}`,
                            })
                          }
                          className="group inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2 text-left transition hover:border-cyan-400"
                        >
                          <img
                            src={c.imageUrl}
                            alt={c.imageName ?? 'Attached evidence'}
                            className="h-14 w-14 rounded-lg object-cover"
                          />
                          <div>
                            <p className="text-xs font-semibold text-[#0B1E3B] group-hover:text-cyan-700">
                              {c.imageName ?? 'Attached Image'}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              Click to inspect attachment
                            </p>
                          </div>
                        </button>
                      </div>
                    )}

                    {/* Status Stepper */}
                    <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1 text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Pending
                      </span>
                      <span className="h-px flex-1 bg-slate-200" />
                      <span
                        className={
                          c.status === 'In Review' || c.status === 'Resolved'
                            ? 'text-cyan-700'
                            : 'text-slate-400'
                        }
                      >
                        In Review
                      </span>
                      <span className="h-px flex-1 bg-slate-200" />
                      <span
                        className={
                          c.status === 'Resolved'
                            ? 'text-emerald-600'
                            : 'text-slate-400'
                        }
                      >
                        Resolved
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {c.location}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Updated: {c.updatedAt}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleHistory(c.id)}
                          className="inline-flex items-center gap-1 font-semibold text-cyan-700 hover:text-cyan-800"
                        >
                          <History className="h-3 w-3" />
                          History ({history.length})
                          {isHistoryOpen ? (
                            <ChevronUp className="h-3 w-3" />
                          ) : (
                            <ChevronDown className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    {c.adminNote && (
                      <div className="mt-2.5 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-700">
                        <strong className="text-[#0B1E3B]">
                          Latest Admin Update ({c.reviewedBy ?? 'Admin'}):
                        </strong>{' '}
                        {c.adminNote}
                      </div>
                    )}

                    {/* Chronological Status History */}
                    {isHistoryOpen && (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
                        <p className="mb-2 text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                          Status History Timeline
                        </p>
                        <ol className="space-y-2 border-l-2 border-cyan-200 pl-3">
                          {history.map((entry, idx) => (
                            <li
                              key={`${c.id}-hist-${idx}`}
                              className="relative text-xs"
                            >
                              <span className="absolute top-1.5 -left-[17px] h-2 w-2 rounded-full bg-cyan-500 ring-2 ring-white" />
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <StatusBadge label={entry.status} />
                                  <span className="font-semibold text-[#0B1E3B]">
                                    {entry.updatedBy}
                                  </span>
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 capitalize">
                                    {entry.role}
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-400">
                                  {entry.timestamp}
                                </span>
                              </div>
                              {entry.note && (
                                <p className="mt-1 text-[11px] text-slate-600">
                                  {entry.note}
                                </p>
                              )}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="text-xs font-bold text-[#0B1E3B]">
                {lightboxImage.title}
              </p>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close image preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-slate-900 p-2">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.title}
                className="max-h-[75vh] w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
