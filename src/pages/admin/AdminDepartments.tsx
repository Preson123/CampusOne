import React, { useState } from 'react';
import { Building2, Edit3, Plus, School, Trash2, X } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import type { Department } from '../../types/campus';

const EMPTY_FORM = {
  code: '',
  name: '',
  head: '',
  labsCount: 3,
  building: '',
};

export const AdminDepartments: React.FC = () => {
  const {
    state,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    addToast,
  } = useCampus();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      head: state.faculty[0]?.name ?? '',
    });
    setShowForm(true);
  };

  const openEdit = (dept: Department) => {
    setEditingId(dept.id);
    setForm({
      code: dept.code,
      name: dept.name,
      head: dept.head,
      labsCount: dept.labsCount,
      building: dept.building,
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.code.trim().length < 2 || form.name.trim().length < 3) {
      addToast({
        title: 'Invalid department details',
        description: 'Enter a valid department code and full name.',
        variant: 'warning',
      });
      return;
    }

    const actualStudents = state.students.filter(
      (s) => s.department === form.name.trim()
    ).length;
    const actualFaculty = state.faculty.filter(
      (f) => f.department === form.name.trim()
    ).length;

    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      head: form.head.trim() || 'TBA',
      studentCount: actualStudents,
      facultyCount: actualFaculty,
      labsCount: Math.max(0, Number(form.labsCount)),
      building: form.building.trim() || 'Main Academic Block',
    };

    if (editingId) {
      updateDepartment(editingId, payload);
    } else {
      addDepartment(payload);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-[#0B1E3B]">
            Academic Department Directory
          </h2>
          <p className="text-xs text-slate-500">
            Student & faculty headcounts are computed live from enrolled records
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B1E3B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#132E57]"
        >
          <Plus className="h-4 w-4 text-cyan-400" />
          Add Department
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-cyan-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#0B1E3B]">
              {editingId ? 'Edit Department' : 'Create New Department'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Code *
              </label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g., BIO"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Department Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Biotechnology & Bioengineering"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Department Head *
              </label>
              <input
                type="text"
                list="faculty-head-options"
                value={form.head}
                onChange={(e) => setForm({ ...form, head: e.target.value })}
                placeholder="Select or type HOD"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                required
              />
              <datalist id="faculty-head-options">
                {state.faculty.map((f) => (
                  <option key={f.id} value={f.name} />
                ))}
              </datalist>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Building / Wing
              </label>
              <input
                type="text"
                value={form.building}
                onChange={(e) => setForm({ ...form, building: e.target.value })}
                placeholder="Bioscience Wing"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Smart Labs
              </label>
              <input
                type="number"
                min={0}
                value={form.labsCount}
                onChange={(e) =>
                  setForm({ ...form, labsCount: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-600 px-5 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
            >
              {editingId ? 'Save Changes' : 'Create Department'}
            </button>
          </div>
        </form>
      )}

      {/* Department Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {state.departments.map((dept) => {
          const liveStudents = state.students.filter(
            (s) => s.department === dept.name
          ).length;
          const liveFaculty = state.faculty.filter(
            (f) => f.department === dept.name
          ).length;
          const liveSubjects = state.subjects.filter(
            (sub) => sub.department === dept.name
          ).length;

          return (
            <div
              key={dept.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-cyan-200 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B1E3B] text-xs font-extrabold text-cyan-300">
                    {dept.code}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0B1E3B]">
                      {dept.name}
                    </h3>
                    <p className="text-xs text-slate-500">HOD: {dept.head}</p>
                  </div>
                </div>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(dept)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-cyan-300 hover:text-[#0B1E3B]"
                    title="Edit department"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteDepartment(dept.id)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:text-rose-600"
                    title="Delete department"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                <div>
                  <p className="text-base font-bold text-[#0B1E3B]">
                    {liveStudents}
                  </p>
                  <p className="text-[10px] text-slate-500">Students</p>
                </div>
                <div>
                  <p className="text-base font-bold text-cyan-700">
                    {liveFaculty}
                  </p>
                  <p className="text-[10px] text-slate-500">Faculty</p>
                </div>
                <div>
                  <p className="text-base font-bold text-slate-700">
                    {liveSubjects}
                  </p>
                  <p className="text-[10px] text-slate-500">Subjects</p>
                </div>
                <div>
                  <p className="text-base font-bold text-slate-700">
                    {dept.labsCount}
                  </p>
                  <p className="text-[10px] text-slate-500">Labs</p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-cyan-600" />
                  {dept.building}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                  <School className="h-3.5 w-3.5 text-slate-400" />
                  {liveFaculty > 0
                    ? `${(liveStudents / liveFaculty).toFixed(1)}:1`
                    : 'No Faculty'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
