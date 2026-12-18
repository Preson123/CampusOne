import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Megaphone,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { StatusBadge } from './StatusBadge';
import {
  canMutateAnnouncement,
  isAnnouncementVisibleToStudent,
} from '../services/campusLogic';
import type {
  Announcement,
  AnnouncementAudience,
  AnnouncementAudienceType,
  AnnouncementCategory,
} from '../types/campus';

const CATEGORIES: AnnouncementCategory[] = [
  'Academic',
  'Event',
  'Facility',
  'Urgent',
];

export const AnnouncementsView: React.FC<{ canPublish?: boolean }> = ({
  canPublish = false,
}) => {
  const {
    state,
    currentUser,
    publishAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    togglePinAnnouncement,
    addToast,
  } = useCampus();

  const defaultDepartment =
    state.currentRole === 'faculty'
      ? currentUser.department || state.departments[0]?.name || 'Computer Science'
      : 'All Departments';

  const defaultAudienceType: AnnouncementAudienceType =
    state.currentRole === 'faculty' ? 'department' : 'all';

  const facultyClasses = useMemo(
    () =>
      state.currentRole === 'faculty'
        ? state.classes.filter((c) => c.facultyId === currentUser.id)
        : state.classes,
    [state.classes, state.currentRole, currentUser.id]
  );

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string>('All');
  const [showComposer, setShowComposer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('Academic');
  const [audienceType, setAudienceType] =
    useState<AnnouncementAudienceType>(defaultAudienceType);
  const [department, setDepartment] = useState(defaultDepartment);
  const [targetClassId, setTargetClassId] = useState(
    facultyClasses[0]?.id ?? ''
  );
  const [targetAudience, setTargetAudience] =
    useState<AnnouncementAudience>('All');
  const [pinned, setPinned] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.announcements]
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
      .filter((a) => {
        let visibleToUser = true;
        if (state.currentRole === 'student') {
          visibleToUser = isAnnouncementVisibleToStudent(
            a,
            { id: currentUser.id, department: currentUser.department },
            state.classes
          );
        } else if (state.currentRole === 'faculty') {
          const aud = a.targetAudience ?? 'All';
          const isAuthor = a.authorId === currentUser.id;
          const deptMatch =
            a.department === 'All Departments' ||
            a.department === currentUser.department;
          visibleToUser =
            isAuthor || (aud !== 'Student' && deptMatch);
        }

        const matchesCat = filterCat === 'All' || a.category === filterCat;
        const matchesQuery =
          !q ||
          a.title.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q) ||
          a.authorName.toLowerCase().includes(q) ||
          a.department.toLowerCase().includes(q);
        return visibleToUser && matchesCat && matchesQuery;
      });
  }, [
    state.announcements,
    state.currentRole,
    state.classes,
    currentUser.id,
    currentUser.department,
    search,
    filterCat,
  ]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setCategory('Academic');
    setAudienceType(defaultAudienceType);
    setDepartment(defaultDepartment);
    setTargetClassId(facultyClasses[0]?.id ?? '');
    setTargetAudience('All');
    setPinned(false);
  };

  const openEdit = (item: Announcement) => {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setCategory(item.category);
    setAudienceType(
      item.audienceType ??
        (item.targetClassId
          ? 'class'
          : item.department === 'All Departments'
            ? 'all'
            : 'department')
    );
    setDepartment(item.department);
    setTargetClassId(item.targetClassId ?? facultyClasses[0]?.id ?? '');
    setTargetAudience(item.targetAudience ?? 'All');
    setPinned(Boolean(item.pinned));
    setShowComposer(true);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) {
      addToast({
        title: 'Title is too short',
        description: 'Please enter at least 4 characters for the headline.',
        variant: 'warning',
      });
      return;
    }
    if (content.trim().length < 10) {
      addToast({
        title: 'Details required',
        description:
          'Please provide at least 10 characters of announcement details.',
        variant: 'warning',
      });
      return;
    }

    const payload = {
      title,
      content,
      category,
      audienceType,
      department:
        audienceType === 'all' ? 'All Departments' : department,
      targetClassId:
        audienceType === 'class' ? targetClassId : undefined,
      targetAudience,
      pinned,
    };

    const res = editingId
      ? updateAnnouncement(editingId, payload)
      : publishAnnouncement(payload);

    if (!res.ok) return;

    resetForm();
    setShowComposer(false);
  };

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search announcements..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-800 outline-none focus:border-cyan-500 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  filterCat === cat
                    ? 'bg-[#0B1E3B] text-cyan-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {canPublish && (
          <button
            type="button"
            onClick={() => {
              if (showComposer) {
                resetForm();
                setShowComposer(false);
              } else {
                resetForm();
                setShowComposer(true);
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B1E3B] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#132E57]"
          >
            <Plus className="h-4 w-4 text-cyan-400" />
            {showComposer ? 'Close Composer' : 'Publish Announcement'}
          </button>
        )}
      </div>

      {/* Composer Form (Faculty / Admin) */}
      {canPublish && showComposer && (
        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-cyan-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex items-center gap-2 text-[#0B1E3B]">
            <Megaphone className="h-5 w-5 text-cyan-600" />
            <h3 className="text-base font-bold">
              {editingId
                ? 'Edit Campus Announcement'
                : 'Broadcast Campus Announcement'}
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Published notices appear immediately on targeted Student, Faculty,
            and Admin dashboards.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Headline *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Guest Lecture on Edge AI at Innovation Auditorium"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as AnnouncementCategory)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Announcement Body *
              </label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write clear instructions, dates, or campus updates..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Audience Scope
                </label>
                <select
                  value={audienceType}
                  onChange={(e) => {
                    const next = e.target.value as AnnouncementAudienceType;
                    setAudienceType(next);
                    if (next === 'all') {
                      setDepartment('All Departments');
                    } else if (
                      next === 'department' &&
                      department === 'All Departments'
                    ) {
                      setDepartment(
                        currentUser.department ||
                          state.departments[0]?.name ||
                          'Computer Science'
                      );
                    }
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500"
                >
                  {state.currentRole === 'admin' && (
                    <option value="all">Campus-Wide (All Departments)</option>
                  )}
                  <option value="department">Specific Department</option>
                  <option value="class">Assigned Class Cohort</option>
                </select>
              </div>

              {audienceType === 'department' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Target Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500"
                  >
                    {state.departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {audienceType === 'class' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Target Class
                  </label>
                  <select
                    value={targetClassId}
                    onChange={(e) => setTargetClassId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500"
                  >
                    {facultyClasses.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.code} — {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Portal Audience
                </label>
                <select
                  value={targetAudience}
                  onChange={(e) =>
                    setTargetAudience(e.target.value as AnnouncementAudience)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-cyan-500"
                >
                  {audienceType === 'class' ? (
                    <option value="Student">Enrolled Students</option>
                  ) : (
                    <>
                      <option value="All">Students & Faculty</option>
                      <option value="Student">Students Only</option>
                      <option value="Faculty">Faculty Only</option>
                    </>
                  )}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="h-4 w-4 accent-[#0B1E3B]"
                />
                Pin announcement to top
              </label>
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowComposer(false);
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-cyan-700"
            >
              {editingId ? 'Save Changes' : 'Publish Now'}
            </button>
          </div>
        </form>
      )}

      {/* Announcements List */}
      <div className="grid gap-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Megaphone className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">
              No announcements match your filter
            </p>
            <p className="text-xs text-slate-500">
              Try clearing the search term or selecting All categories.
            </p>
          </div>
        ) : (
          filtered.map((item) => (
            <article
              key={item.id}
              className={`rounded-2xl border bg-white p-5 shadow-xs transition hover:shadow-md ${
                item.pinned
                  ? 'border-cyan-300 ring-1 ring-cyan-500/15'
                  : 'border-slate-200/80'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1E3B] px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                        <Pin className="h-3 w-3" />
                        Pinned
                      </span>
                    )}
                    <StatusBadge label={item.category} />
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {item.targetLabel ?? item.department}
                    </span>
                    {item.targetAudience && item.targetAudience !== 'All' && (
                      <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-700">
                        {item.targetAudience} Only
                      </span>
                    )}
                  </div>
                  <h3 className="pt-1 text-base font-bold text-[#0B1E3B]">
                    {item.title}
                  </h3>
                </div>

                {canPublish && canMutateAnnouncement(item, currentUser) && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-cyan-300 hover:text-[#0B1E3B]"
                      title="Edit announcement"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePinAnnouncement(item.id)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-cyan-300 hover:text-cyan-700"
                      title={item.pinned ? 'Unpin' : 'Pin'}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAnnouncement(item.id)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-600"
                      title="Delete announcement"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                {item.content}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>
                  Posted by{' '}
                  <strong className="font-semibold text-slate-700">
                    {item.authorName}
                  </strong>{' '}
                  ({item.authorRole})
                </span>
                <span>{item.createdAt}</span>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};
