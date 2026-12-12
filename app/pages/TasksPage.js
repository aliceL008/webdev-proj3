'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  Home,
  Table2,
  Calendar as CalendarIcon,
  Users,
  MessageSquare,
  Bell,
  Settings,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  AlertCircle,
  Sparkles,
  X,
  Trash2,
  Edit3,
  Link2,
  Paperclip,
  Video,
  Repeat,
  Send,
  SlidersHorizontal,
  Eye,
  EyeOff,
  ExternalLink,
  Copy,
  UserPlus,
  CalendarPlus,
  Shield,
  Keyboard,
  RefreshCw,
  FolderKanban,
  MoreHorizontal,
  GripVertical,
  ArrowRight,
  Menu,
  Layers,
  Info,
  Undo2,
  Command,
  ListFilter
} from 'lucide-react';

const STATUSES = ['To do', 'In progress', 'Waiting on', 'Done'];
const PRIORITIES = ['Urgent', 'High', 'Medium', 'Low'];
const RECURRENCE_OPTIONS = ['One-time', 'Daily', 'Weekly', 'Monthly'];

const STATUS_STYLES = {
  'To do': 'bg-slate-100 text-slate-700 border-slate-200',
  'In progress': 'bg-blue-50 text-[#1D63ED] border-blue-200',
  'Waiting on': 'bg-amber-50 text-amber-800 border-amber-200',
  Done: 'bg-emerald-50 text-emerald-700 border-emerald-200'
};

const PRIORITY_STYLES = {
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200',
  High: 'bg-amber-50 text-amber-800 border-amber-200',
  Medium: 'bg-slate-100 text-slate-700 border-slate-200',
  Low: 'bg-slate-50 text-slate-500 border-slate-200'
};

function getLocalISODate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return 'No date';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatTime12h(time24) {
  if (!time24) return '5:00 PM';
  const [hRaw, mRaw] = time24.split(':').map(Number);
  if (Number.isNaN(hRaw)) return time24;
  const suffix = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12}:${String(mRaw || 0).padStart(2, '0')} ${suffix}`;
}

function isDueToday(task) {
  if (!task || task.status === 'Done') return false;
  return task.deadline === getLocalISODate(0);
}

function isOverdue(task) {
  if (!task || task.status === 'Done' || !task.deadline) return false;
  const today = getLocalISODate(0);
  if (task.deadline < today) return true;
  if (task.deadline === today && task.deadlineTime) {
    const now = new Date();
    const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return task.deadlineTime < nowHHMM;
  }
  return false;
}

// ============================================================================
// ADD TASK COMPOSER CARD (METADATA & DOCS AT TOP, FREEFORM INPUTS BELOW)
// ============================================================================

export function AddTaskComposerCard({
  quickComposerInputRef,
  members,
  currentMember,
  allProjects,
  onCreateTask
}) {
  const [assigneeInput, setAssigneeInput] = useState('Me');
  const [projectInput, setProjectInput] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [deadlineDate, setDeadlineDate] = useState(getLocalISODate(0));
  const [deadlineTime, setDeadlineTime] = useState('17:00');
  const [recurrence, setRecurrence] = useState('One-time');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [links, setLinks] = useState([]);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrlDraft, setLinkUrlDraft] = useState('');
  const fileInputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const matchedMember = members.find(
      (m) =>
        m.name.toLowerCase().includes(assigneeInput.trim().toLowerCase()) ||
        (assigneeInput.trim().toLowerCase() === 'me' && m.id === currentMember.id)
    );

    onCreateTask({
      title: title.trim(),
      description: description.trim(),
      notes: description.trim().split('\n')[0] || '',
      project: projectInput.trim(),
      assignees: [matchedMember ? matchedMember.id : currentMember.id],
      priority,
      deadline: deadlineDate || getLocalISODate(0),
      deadlineTime: deadlineTime || '17:00',
      recurrence,
      attachments,
      links
    });

    setTitle('');
    setDescription('');
    setAttachments([]);
    setLinks([]);
    setShowLinkInput(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3.5"
    >
      {/* Top Bar: Assignee, Group, Priority, Deadline Date/Time, Occurrence, Attach File & Link */}
      <div className="flex flex-wrap items-center gap-2 text-xs pb-3 border-b border-slate-100">
        <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-lg px-2.5 py-1.5">
          <span className="text-slate-400">To:</span>
          <input
            type="text"
            list="cadence-members-list"
            value={assigneeInput}
            onChange={(e) => setAssigneeInput(e.target.value)}
            placeholder="Assignee"
            className="w-24 font-medium text-slate-800 bg-transparent focus:outline-none"
          />
          <datalist id="cadence-members-list">
            <option value="Me" />
            {members.map((m) => (
              <option key={m.id} value={m.name} />
            ))}
          </datalist>
        </div>

        <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/90 rounded-lg px-2.5 py-1.5">
          <span className="text-slate-400">Group:</span>
          <input
            type="text"
            list="cadence-groups-list"
            value={projectInput}
            onChange={(e) => setProjectInput(e.target.value)}
            placeholder="Group"
            className="w-28 font-medium text-slate-800 bg-transparent focus:outline-none"
          />
          <datalist id="cadence-groups-list">
            {allProjects.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </div>

        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="bg-slate-50 border border-slate-200/90 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:border-[#1D63ED]"
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p} priority
            </option>
          ))}
        </select>

        <input
          type="date"
          value={deadlineDate}
          onChange={(e) => setDeadlineDate(e.target.value)}
          className="bg-slate-50 border border-slate-200/90 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-[#1D63ED]"
        />

        <input
          type="time"
          value={deadlineTime}
          onChange={(e) => setDeadlineTime(e.target.value)}
          className="bg-slate-50 border border-slate-200/90 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-[#1D63ED]"
        />

        <select
          value={recurrence}
          onChange={(e) => setRecurrence(e.target.value)}
          className="bg-slate-50 border border-slate-200/90 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-[#1D63ED]"
        >
          {RECURRENCE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || []).map((f) => ({
              name: f.name,
              size: `${Math.max(1, Math.round(f.size / 1024))} KB`
            }));
            if (files.length) setAttachments((prev) => [...prev, ...files]);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
        >
          <Paperclip className="w-3.5 h-3.5" />
          <span>Attach file</span>
        </button>

        <button
          type="button"
          onClick={() => setShowLinkInput((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
        >
          <Link2 className="w-3.5 h-3.5" />
          <span>Add link</span>
        </button>
      </div>

      {/* Optional Link Input & Attached Chips */}
      {(showLinkInput || attachments.length > 0 || links.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {showLinkInput && (
            <div className="flex items-center gap-1.5">
              <input
                type="url"
                value={linkUrlDraft}
                onChange={(e) => setLinkUrlDraft(e.target.value)}
                placeholder="https://..."
                className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs w-56"
              />
              <button
                type="button"
                onClick={() => {
                  if (!linkUrlDraft.trim()) return;
                  setLinks((prev) => [
                    ...prev,
                    { label: linkUrlDraft.trim(), url: linkUrlDraft.trim() }
                  ]);
                  setLinkUrlDraft('');
                  setShowLinkInput(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
              >
                Add
              </button>
            </div>
          )}

          {attachments.map((att, idx) => (
            <span
              key={`att-${idx}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700"
            >
              <Paperclip className="w-3 h-3" />
              <span>{att.name}</span>
              <button
                type="button"
                onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                className="text-slate-400 hover:text-rose-600"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}

          {links.map((lnk, idx) => (
            <span
              key={`lnk-${idx}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-[#1D63ED]"
            >
              <Link2 className="w-3 h-3" />
              <span className="truncate max-w-[180px]">{lnk.label}</span>
              <button
                type="button"
                onClick={() => setLinks((prev) => prev.filter((_, i) => i !== idx))}
                className="text-blue-400 hover:text-rose-600"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Task Title & Description Text Inputs Underneath */}
      <div className="space-y-2.5">
        <input
          ref={quickComposerInputRef}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task title (press N anytime)..."
          className="w-full text-sm font-semibold text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
        />

        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add task description, acceptance criteria, or context..."
            className="flex-1 text-xs text-slate-700 placeholder:text-slate-400 bg-slate-50/70 border border-slate-200/80 rounded-xl px-3 py-2 focus:bg-white focus:outline-none focus:border-[#1D63ED]"
          />

          <button
            type="submit"
            disabled={!title.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1D63ED] text-white text-xs font-semibold hover:bg-[#1E40AF] disabled:opacity-40 transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add task</span>
          </button>
        </div>
      </div>
    </form>
  );
}

// ============================================================================
// CALENDAR & SMART SCHEDULING VIEW
// ============================================================================

// ============================================================================
// TEAM & AVAILABILITY VIEW
// ============================================================================


export function TasksWorkspaceView({
  activeDeadlineAlerts,
  setSelectedTaskId,
  handleSnoozeDeadlineOneHour,
  setDismissedAlerts,
  quickComposerInputRef,
  members,
  currentMember,
  allProjects,
  handleCreateTask,
  handleAddExampleTasks,
  taskCount,
  statusTab,
  setStatusTab,
  openTasks,
  todayTasksCount,
  waitingTasksCount,
  slippedTasksCount,
  doneTasksCount,
  projectFilter,
  setProjectFilter,
  groupByProject,
  setGroupByProject,
  searchInputRef,
  searchQuery,
  setSearchQuery,
  filteredTasks,
  handleUpdateTask,
  openTaskDetailPage
}) {
  return (
          <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
            {activeDeadlineAlerts.length > 0 && (
              <div className="bg-white border border-slate-200/90 rounded-xl px-4 py-2.5 flex items-center gap-3 overflow-x-auto shadow-2xs">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 shrink-0">
                  <Bell className="w-3.5 h-3.5 text-[#1D63ED]" />
                  <span>Active deadline alerts ({activeDeadlineAlerts.length})</span>
                </div>
                <div className="flex items-center gap-2">
                  {activeDeadlineAlerts.map((t) => (
                    <div
                      key={t.id}
                      className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-xs shrink-0"
                    >
                      <button
                        onClick={() => setSelectedTaskId(t.id)}
                        className="font-medium text-slate-800 hover:text-[#1D63ED] truncate max-w-[180px]"
                      >
                        {t.title}
                      </button>
                      <span className="font-mono text-[11px] text-slate-500">
                        {formatDisplayDate(t.deadline)}, {formatTime12h(t.deadlineTime)}
                      </span>
                      <button
                        onClick={() => handleSnoozeDeadlineOneHour(t)}
                        className="font-mono text-[11px] font-semibold text-[#1D63ED] hover:underline"
                      >
                        +1h
                      </button>
                      <button
                        onClick={() => setDismissedAlerts((prev) => [...prev, t.id])}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {taskCount === 0 && (
              <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">New to Cadence?</h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Add a few example tasks to explore priorities, deadlines, and groups. You can edit or delete them anytime.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddExampleTasks}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1D63ED] text-white text-xs font-semibold hover:bg-[#1E40AF] shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Add example tasks
                </button>
              </div>
            )}

            <AddTaskComposerCard
              quickComposerInputRef={quickComposerInputRef}
              members={members}
              currentMember={currentMember}
              allProjects={allProjects}
              onCreateTask={handleCreateTask}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {[
                  { id: 'open', label: `Open (${openTasks.length})` },
                  { id: 'today', label: `Today (${todayTasksCount})` },
                  { id: 'waiting', label: `Waiting (${waitingTasksCount})` },
                  { id: 'slipped', label: `Slipped (${slippedTasksCount})` },
                  { id: 'done', label: `Done (${doneTasksCount})` }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setStatusTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                      statusTab === tab.id
                        ? 'bg-[#1D63ED] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-600 focus:outline-none focus:border-[#1D63ED]"
                >
                  <option value="all">All projects</option>
                  {allProjects.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setGroupByProject((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    groupByProject
                      ? 'bg-blue-50 border-blue-200 text-[#1D63ED]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Group</span>
                </button>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tasks (press /)..."
                    className="pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#1D63ED] w-52 sm:w-64"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl overflow-x-auto shadow-2xs">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pl-4 pr-2 w-10"></th>
                    <th className="py-3 px-3 min-w-[280px]">Task</th>
                    <th className="py-3 px-3 w-36">Status</th>
                    <th className="py-3 px-3 w-44">Owner</th>
                    <th className="py-3 px-3 w-40">Deadline</th>
                    <th className="py-3 px-3 w-28">Priority</th>
                    <th className="py-3 px-3 w-28">Progress</th>
                    <th className="py-3 pl-3 pr-4 w-20 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                        No tasks match the current filter. Use the composer above to add one.
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((task) => {
                      const primaryOwner =
                        members.find((m) => (task.assignees || []).includes(m.id)) || currentMember;
                      const ownerLabel =
                        primaryOwner?.id === currentMember?.id ? 'Me' : primaryOwner?.name || 'Me';
                      const isGuestOwner = primaryOwner?.status === 'invited';

                      return (
                        <tr
                          key={task.id}
                          className="group hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-3.5 pl-4 pr-2 align-top">
                            <input
                              type="checkbox"
                              checked={task.status === 'Done'}
                              onChange={(e) =>
                                handleUpdateTask(
                                  task.id,
                                  {
                                    status: e.target.checked ? 'Done' : 'To do',
                                    progress: e.target.checked ? 100 : task.progress
                                  },
                                  e.target.checked ? 'Marked task complete' : 'Reopened task'
                                )
                              }
                              className="mt-1 w-4 h-4 rounded border-slate-300 text-[#1D63ED] focus:ring-[#1D63ED] cursor-pointer"
                            />
                          </td>

                          <td
                            onClick={() => openTaskDetailPage(task.id, 'tasks')}
                            className="py-3.5 px-3 align-top cursor-pointer"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`font-semibold text-[14px] ${
                                  task.status === 'Done'
                                    ? 'line-through text-slate-400'
                                    : 'text-slate-900 group-hover:text-[#1D63ED]'
                                }`}
                              >
                                {task.title}
                              </span>

                              {task.recurrence && task.recurrence !== 'One-time' && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-[11px] font-medium text-slate-500">
                                  <Repeat className="w-2.5 h-2.5" />
                                  {task.recurrence.toLowerCase()}
                                </span>
                              )}

                              {(task.links?.length > 0 || task.attachments?.length > 0) && (
                                <span className="inline-flex items-center gap-1 text-slate-400 text-xs">
                                  {task.links?.length > 0 && <Link2 className="w-3.5 h-3.5 text-[#1D63ED]" />}
                                  {task.attachments?.length > 0 && (
                                    <Paperclip className="w-3.5 h-3.5 text-slate-500" />
                                  )}
                                </span>
                              )}
                            </div>

                            {(task.description || task.notes) && (
                              <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                                {task.description || task.notes}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            <select
                              value={task.status}
                              onChange={(e) =>
                                handleUpdateTask(
                                  task.id,
                                  { status: e.target.value },
                                  `Changed status to ${e.target.value}`
                                )
                              }
                              className={`text-xs font-medium rounded-lg px-2.5 py-1.5 border cursor-pointer focus:outline-none ${
                                STATUS_STYLES[task.status] || STATUS_STYLES['To do']
                              }`}
                            >
                              {STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="py-3.5 px-3 align-top text-xs">
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${
                                isGuestOwner ? 'text-amber-700' : 'text-slate-700'
                              }`}
                            >
                              {isGuestOwner && <Users className="w-3.5 h-3.5 text-amber-600" />}
                              <span className="truncate max-w-[140px]">{ownerLabel}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-3 align-top font-mono text-xs">
                            <p
                              className={
                                isOverdue(task) ? 'text-rose-600 font-semibold' : 'text-slate-700'
                              }
                            >
                              {formatDisplayDate(task.deadline)}, {formatTime12h(task.deadlineTime)}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5 inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {task.durationMinutes || 45}m
                            </p>
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            <select
                              value={task.priority}
                              onChange={(e) =>
                                handleUpdateTask(
                                  task.id,
                                  { priority: e.target.value },
                                  `Set priority to ${e.target.value}`
                                )
                              }
                              className={`text-xs font-medium rounded-md px-2 py-1 border cursor-pointer focus:outline-none ${
                                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                              }`}
                            >
                              {PRIORITIES.map((p) => (
                                <option key={p} value={p}>
                                  {p}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="py-3.5 px-3 align-top">
                            <div className="flex items-center gap-2">
                              <div className="w-14 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#1D63ED] rounded-full"
                                  style={{ width: `${task.progress || 0}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-mono text-slate-500">
                                {task.progress || 0}%
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 pl-3 pr-4 align-top text-right">
                            <button
                              onClick={() => openTaskDetailPage(task.id, 'tasks')}
                              className="text-xs font-semibold text-slate-700 hover:text-[#1D63ED] px-2 py-1 rounded hover:bg-blue-50/60 transition-colors"
                            >
                              Open
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
  );
}
