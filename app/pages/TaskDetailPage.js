'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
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

export function TaskDetailPageView({
  task,
  isSplitPane = false,
  members,
  channels,
  meetings,
  allProjects,
  currentUserName,
  originView,
  onBackToOrigin,
  onCloseTaskPane,
  onNavigateToTasks,
  onUpdateTask,
  onDeleteTask,
  onAddComment,
  onOpenChannel,
  onScheduleMeetingForTask
}) {
  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [propDraft, setPropDraft] = useState({
    title: task.title || '',
    description: task.description || task.initialDescription || '',
    status: task.status || 'To do',
    priority: task.priority || 'Medium',
    project: task.project || '',
    deadline: task.deadline || '',
    deadlineTime: task.deadlineTime || '17:00',
    recurrence: task.recurrence || 'One-time',
    progress: task.progress || 0,
    durationMinutes: task.durationMinutes || 45,
    notes: task.notes || '',
    assignees: task.assignees || []
  });

  const [completedInput, setCompletedInput] = useState('');
  const [remainingInput, setRemainingInput] = useState('');
  const [updateAssigneeIds, setUpdateAssigneeIds] = useState(task.assignees || []);
  const [progressPercentDraft, setProgressPercentDraft] = useState(task.progress || 0);

  const [commentDraft, setCommentDraft] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newAttachmentName, setNewAttachmentName] = useState('');

  const allAssignees = useMemo(() => {
    const ids = task.assignees || [];
    return ids.map((id) => members.find((m) => m.id === id)).filter(Boolean);
  }, [task.assignees, members]);

  const relatedMeetings = useMemo(
    () => (meetings || []).filter((m) => m.taskId === task.id),
    [meetings, task.id]
  );

  const timelineUpdates = useMemo(() => {
    const baseInitialDesc =
      task.initialDescription || task.description || 'Initial task scope recorded.';
    const initialEntry = {
      id: `init-${task.id}`,
      isInitial: true,
      actor: members[0]?.name || currentUserName,
      detail: `Initial description: ${baseInitialDesc}`,
      timestamp:
        task.createdAt ||
        (task.history && task.history[0]?.timestamp) ||
        Date.now() - 86400000
    };

    const rawHistory = (task.history || []).filter(
      (h, idx) => !(idx === 0 && (h.action || '').toLowerCase().includes('created task'))
    );

    const combined = [initialEntry, ...rawHistory];
    return combined.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  }, [task, members, currentUserName]);

  const handleSaveSummaryAndProperties = () => {
    const changes = [];
    const currentDesc = task.description || task.initialDescription || '';
    if (propDraft.title.trim() && propDraft.title.trim() !== task.title) {
      changes.push(`title -> "${propDraft.title.trim()}"`);
    }
    if (propDraft.description.trim() !== currentDesc) {
      changes.push(`description -> "${propDraft.description.trim() || 'Cleared'}"`);
    }
    if (propDraft.status !== task.status) changes.push(`status -> ${propDraft.status}`);
    if (propDraft.priority !== task.priority) changes.push(`priority -> ${propDraft.priority}`);
    if (propDraft.project !== task.project) changes.push(`group -> ${propDraft.project}`);
    if (propDraft.deadline !== task.deadline) {
      changes.push(`deadline -> ${formatDisplayDate(propDraft.deadline)}`);
    }
    if (propDraft.deadlineTime !== task.deadlineTime) {
      changes.push(`time -> ${formatTime12h(propDraft.deadlineTime)}`);
    }
    if (propDraft.recurrence !== task.recurrence) changes.push(`occurrence -> ${propDraft.recurrence}`);
    if (Number(propDraft.progress) !== Number(task.progress || 0)) {
      changes.push(`progress -> ${Number(propDraft.progress)}%`);
    }
    if (Number(propDraft.durationMinutes) !== Number(task.durationMinutes || 45)) {
      changes.push(`duration -> ${Number(propDraft.durationMinutes)}m`);
    }
    if (propDraft.notes !== (task.notes || '')) changes.push('updated quick status note');

    const prevAssignees = [...(task.assignees || [])].sort().join(',');
    const nextAssignees = [...(propDraft.assignees || [])].sort().join(',');
    if (prevAssignees !== nextAssignees) changes.push('updated assigned members');

    const note =
      changes.length > 0
        ? `Edited summary & properties: ${changes.join(', ')}`
        : 'Saved task summary & properties';

    onUpdateTask(
      task.id,
      {
        title: propDraft.title.trim() || task.title,
        description: propDraft.description.trim(),
        initialDescription: task.initialDescription || propDraft.description.trim(),
        status: propDraft.status,
        priority: propDraft.priority,
        project: propDraft.project,
        deadline: propDraft.deadline,
        deadlineTime: propDraft.deadlineTime,
        recurrence: propDraft.recurrence,
        progress: Number(propDraft.progress),
        durationMinutes: Number(propDraft.durationMinutes),
        notes: propDraft.notes,
        assignees: propDraft.assignees
      },
      note
    );
    setIsEditingSummary(false);
  };

  const handlePostProgressUpdate = (e) => {
    e.preventDefault();
    if (!completedInput.trim() && !remainingInput.trim()) return;

    const parts = [];
    if (completedInput.trim()) parts.push(`Completed: ${completedInput.trim()}`);
    if (remainingInput.trim()) parts.push(`Needs to be completed: ${remainingInput.trim()}`);
    const assigneeNames = (updateAssigneeIds || [])
      .map((id) => members.find((m) => m.id === id)?.name)
      .filter(Boolean);
    if (assigneeNames.length > 0) {
      parts.push(`On it: ${assigneeNames.join(', ')}`);
    }
    const summaryText = parts.join(' · ');

    onUpdateTask(
      task.id,
      {
        progress: Number(progressPercentDraft),
        assignees: updateAssigneeIds
      },
      summaryText
    );

    setCompletedInput('');
    setRemainingInput('');
  };

  return (
    <div className={`w-full mx-auto px-4 sm:px-6 py-6 space-y-6 ${isSplitPane ? 'max-w-none' : 'max-w-5xl'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={onBackToOrigin}
            className="font-medium text-slate-600 hover:text-[#1D63ED] px-1.5 py-0.5 rounded hover:bg-blue-50/70 transition-colors"
          >
            {originView === 'home' ? 'Overview' : 'Back'}
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

          <button
            type="button"
            onClick={() => onNavigateToTasks(task.project)}
            className="font-medium text-slate-600 hover:text-[#1D63ED] px-1.5 py-0.5 rounded hover:bg-blue-50/70 transition-colors"
          >
            {task.project || 'No group'}
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

          <button
            type="button"
            onClick={() => onNavigateToTasks('all')}
            className="font-medium text-slate-600 hover:text-[#1D63ED] px-1.5 py-0.5 rounded hover:bg-blue-50/70 transition-colors"
          >
            Tasks
          </button>

          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

          <span className="font-semibold text-slate-900 px-1.5 py-0.5">{task.title}</span>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onDeleteTask(task)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete task</span>
          </button>
          {isSplitPane && (
            <button
              type="button"
              onClick={onCloseTaskPane}
              aria-label="Close task pane"
              title="Close task pane"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 1. TASK SUMMARY */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-2 flex-1 min-w-[240px]">
            {isEditingSummary ? (
              <input
                type="text"
                value={propDraft.title}
                onChange={(e) => setPropDraft((p) => ({ ...p, title: e.target.value }))}
                className="w-full text-lg font-bold text-slate-900 border border-blue-300 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            ) : (
              <h1 className="text-xl font-bold text-slate-900">{task.title}</h1>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                  STATUS_STYLES[task.status] || STATUS_STYLES['To do']
                }`}
              >
                {task.status}
              </span>
              <span
                className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                  PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                }`}
              >
                {task.priority}
              </span>
              <span className="text-xs text-slate-600 pl-1">
                Deadline:{' '}
                <span className="font-mono font-medium text-slate-800">
                  {formatDisplayDate(task.deadline)} · {formatTime12h(task.deadlineTime)}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isEditingSummary ? (
              <button
                type="button"
                onClick={() => {
                  setPropDraft({
                    title: task.title || '',
                    description: task.description || task.initialDescription || '',
                    status: task.status || 'To do',
                    priority: task.priority || 'Medium',
                    project: task.project || '',
                    deadline: task.deadline || '',
                    deadlineTime: task.deadlineTime || '17:00',
                    recurrence: task.recurrence || 'One-time',
                    progress: task.progress || 0,
                    durationMinutes: task.durationMinutes || 45,
                    notes: task.notes || '',
                    assignees: task.assignees || []
                  });
                  setIsEditingSummary(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsEditingSummary(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSummaryAndProperties}
                  className="px-3 py-1.5 rounded-lg bg-[#1D63ED] text-white text-xs font-medium"
                >
                  Save
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-1 text-xs">
          <label className="block text-[11px] text-slate-400">Description</label>
          {isEditingSummary ? (
            <textarea
              rows={3}
              value={propDraft.description}
              onChange={(e) => setPropDraft((p) => ({ ...p, description: e.target.value }))}
              className="w-full border border-blue-300 rounded-lg px-3 py-2 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          ) : (
            <p className="text-xs font-medium text-slate-800 leading-relaxed py-1">
              {task.description || task.initialDescription || 'No task description provided yet.'}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5 text-xs pt-1">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Status</label>
            {isEditingSummary ? (
              <select
                value={propDraft.status}
                onChange={(e) => setPropDraft((p) => ({ ...p, status: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            ) : (
              <p className="font-medium text-slate-800 py-1.5">{task.status}</p>
            )}
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Priority</label>
            {isEditingSummary ? (
              <select
                value={propDraft.priority}
                onChange={(e) => setPropDraft((p) => ({ ...p, priority: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                {PRIORITIES.map((pr) => (
                  <option key={pr} value={pr}>
                    {pr}
                  </option>
                ))}
              </select>
            ) : (
              <p className="font-medium text-slate-800 py-1.5">{task.priority}</p>
            )}
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Group</label>
            {isEditingSummary ? (
              <select
                value={propDraft.project}
                onChange={(e) => setPropDraft((p) => ({ ...p, project: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                {allProjects.map((proj) => (
                  <option key={proj} value={proj}>
                    {proj}
                  </option>
                ))}
              </select>
            ) : (
              <p className="font-medium text-slate-800 py-1.5">{task.project}</p>
            )}
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Deadline</label>
            {isEditingSummary ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={propDraft.deadline}
                  onChange={(e) => setPropDraft((p) => ({ ...p, deadline: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-2 py-1.5 bg-white"
                />
                <input
                  type="time"
                  value={propDraft.deadlineTime}
                  onChange={(e) => setPropDraft((p) => ({ ...p, deadlineTime: e.target.value }))}
                  className="border border-slate-200 rounded-lg px-2 py-1.5 bg-white"
                />
              </div>
            ) : (
              <p className="font-mono font-medium text-slate-800 py-1.5">
                {formatDisplayDate(task.deadline)} · {formatTime12h(task.deadlineTime)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Occurrence</label>
            {isEditingSummary ? (
              <select
                value={propDraft.recurrence}
                onChange={(e) => setPropDraft((p) => ({ ...p, recurrence: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white"
              >
                {RECURRENCE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            ) : (
              <p className="font-medium text-slate-800 py-1.5">{task.recurrence || 'One-time'}</p>
            )}
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Progress</label>
            {isEditingSummary ? (
              <input
                type="number"
                min={0}
                max={100}
                value={propDraft.progress}
                onChange={(e) => setPropDraft((p) => ({ ...p, progress: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white font-mono"
              />
            ) : (
              <p className="font-mono font-medium text-slate-800 py-1.5">{task.progress || 0}%</p>
            )}
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Duration (mins)</label>
            {isEditingSummary ? (
              <input
                type="number"
                min={5}
                step={5}
                value={propDraft.durationMinutes}
                onChange={(e) => setPropDraft((p) => ({ ...p, durationMinutes: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white font-mono"
              />
            ) : (
              <p className="font-mono font-medium text-slate-800 py-1.5">
                {task.durationMinutes || 45}m
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Assigned</label>
            {isEditingSummary ? (
              <div className="flex flex-wrap gap-1">
                {members.map((m) => {
                  const active = (propDraft.assignees || []).includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setPropDraft((p) => ({
                          ...p,
                          assignees: active
                            ? (p.assignees || []).filter((id) => id !== m.id)
                            : [...(p.assignees || []), m.id]
                        }))
                      }
                      className={`px-2 py-0.5 rounded-full text-[11px] border ${
                        active
                          ? 'bg-blue-50 text-[#1D63ED] border-blue-200 font-medium'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {m.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="font-medium text-slate-800 py-1.5">
                {allAssignees.length > 0
                  ? allAssignees.map((a) => a.name).join(', ')
                  : currentUserName}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 2. PROGRESS SECTION */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Progress</h2>
          <div className="flex items-center gap-2.5">
            <div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1D63ED] rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, Number(task.progress) || 0))}%` }}
              />
            </div>
            <span className="font-mono text-xs font-semibold text-slate-700">
              {task.progress || 0}%
            </span>
          </div>
        </div>

        <form
          onSubmit={handlePostProgressUpdate}
          className="border border-slate-200/80 rounded-xl p-4 bg-slate-50/40 space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-800 mb-1.5">
                What has been completed
              </label>
              <textarea
                rows={2}
                value={completedInput}
                onChange={(e) => setCompletedInput(e.target.value)}
                placeholder="Summarize completed deliverables or milestones..."
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-[#1D63ED]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1.5">
                What needs to be completed
              </label>
              <textarea
                rows={2}
                value={remainingInput}
                onChange={(e) => setRemainingInput(e.target.value)}
                placeholder="Outline remaining items, blockers, or next steps..."
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-[#1D63ED]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-slate-600 mr-1">Who needs to be on it:</span>
              {members.map((m) => {
                const selected = (updateAssigneeIds || []).includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setUpdateAssigneeIds((prev) =>
                        selected ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                      )
                    }
                    className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                      selected
                        ? 'bg-blue-50 text-[#1D63ED] border-blue-200 font-medium'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <span>Completion %</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={progressPercentDraft}
                  onChange={(e) => setProgressPercentDraft(e.target.value)}
                  className="w-16 bg-white border border-slate-200 rounded-lg px-2 py-1 font-mono text-slate-900"
                />
              </label>

              <button
                type="submit"
                disabled={!completedInput.trim() && !remainingInput.trim()}
                className="px-4 py-2 rounded-lg bg-[#1D63ED] text-white font-semibold hover:bg-[#1E40AF] disabled:opacity-40"
              >
                Post progress update
              </button>
            </div>
          </div>
        </form>

        <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
          <p className="font-semibold uppercase tracking-wider text-[11px] text-slate-400">
            Team Updates Timeline
          </p>
          <div className="relative pl-5 border-l-2 border-slate-200 space-y-3.5">
            {timelineUpdates.map((entry) => (
              <div key={entry.id} className="relative">
                <span
                  className={`absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                    entry.isInitial ? 'bg-slate-500' : 'bg-[#1D63ED]'
                  }`}
                />
                <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {entry.isInitial ? 'Initial Description' : entry.actor}
                      </span>
                      {!entry.isInitial && (
                        <span className="text-[11px] font-mono text-slate-500">
                          · {task.progress || 0}%
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">
                      {new Date(entry.timestamp).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric'
                      })}{' '}
                      ·{' '}
                      {new Date(entry.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    {entry.detail || entry.action}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. DISCUSSION SECTION */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Discussion</h2>
            <span className="text-xs text-slate-400">{(task.comments || []).length} messages</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="max-w-48 truncate text-xs text-slate-500"># {task.title}</span>
            <button
              type="button"
              onClick={() => onOpenChannel(task.id)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#1D63ED] border border-blue-200 font-medium hover:bg-blue-100/70"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>View channel</span>
            </button>
          </div>
        </div>

        <div className="space-y-2.5 text-xs">
          {(task.comments || []).length === 0 ? (
            <p className="text-slate-400">No discussion messages yet.</p>
          ) : (
            (task.comments || []).map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{c.authorName}</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {new Date(c.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
                <p className="text-slate-700">{c.text}</p>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!commentDraft.trim()) return;
            onAddComment(commentDraft.trim());
            setCommentDraft('');
          }}
          className="flex items-center gap-2 text-xs"
        >
          <input
            type="text"
            value={commentDraft}
            onChange={(e) => setCommentDraft(e.target.value)}
            placeholder="Start or reply to a discussion..."
            className="flex-1 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-[#1D63ED]"
          />
          <button
            type="submit"
            disabled={!commentDraft.trim()}
            className="px-4 py-2 rounded-xl bg-[#1D63ED] text-white font-medium hover:bg-[#1E40AF] disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <span>Send</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </section>

      {/* 4. SCHEDULE A TEAM MEETING SECTION */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Schedule a team meeting</h2>
            <p className="text-slate-500 mt-0.5">
              Coordinate a live sync tied directly to this task ({relatedMeetings.length} scheduled)
            </p>
          </div>
          <button
            type="button"
            onClick={onScheduleMeetingForTask}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D63ED] text-white font-medium hover:bg-[#1E40AF]"
          >
            <Video className="w-3.5 h-3.5" />
            <span>Schedule team meeting</span>
          </button>
        </div>

        {relatedMeetings.length > 0 && (
          <div className="divide-y divide-slate-100">
            {relatedMeetings.map((mtg) => {
              const participantNames = (mtg.attendees || [])
                .map((id) => members.find((m) => m.id === id)?.name)
                .filter(Boolean);
              return (
                <div key={mtg.id} className="py-3 first:pt-1 last:pb-1 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{mtg.title}</span>
                    <span className="font-mono text-slate-500">
                      {formatDisplayDate(mtg.date)} · {formatTime12h(mtg.startTime)}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    <span className="font-medium text-slate-700">Participants:</span>{' '}
                    {participantNames.length > 0 ? participantNames.join(', ') : currentUserName}
                  </p>
                  <p className="text-slate-600">
                    <span className="font-medium text-slate-700">Agenda:</span>{' '}
                    {mtg.agenda || `Review progress and next steps for "${task.title}".`}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. LINKS & ATTACHMENTS SECTION */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4 text-xs">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-sm font-semibold text-slate-900">Links & Attachments</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="font-semibold text-slate-800">Links</p>
            {(task.links || []).map((lnk, i) => (
              <div key={i} className="flex items-center justify-between text-slate-600">
                <span className="truncate">{lnk.label || lnk.url}</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateTask(
                      task.id,
                      { links: (task.links || []).filter((_, idx) => idx !== i) },
                      'Removed link'
                    )
                  }
                  className="text-slate-400 hover:text-rose-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newLinkLabel}
                onChange={(e) => setNewLinkLabel(e.target.value)}
                placeholder="Link label"
                className="w-28 border border-slate-200 rounded-lg px-2 py-1"
              />
              <input
                type="url"
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                placeholder="https://..."
                className="flex-1 border border-slate-200 rounded-lg px-2 py-1"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newLinkUrl.trim()) return;
                  const nextLinks = [
                    ...(task.links || []),
                    { label: newLinkLabel.trim() || newLinkUrl.trim(), url: newLinkUrl.trim() }
                  ];
                  onUpdateTask(task.id, { links: nextLinks }, 'Added task link');
                  setNewLinkLabel('');
                  setNewLinkUrl('');
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-medium"
              >
                Add
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-slate-800">Attachments</p>
            {(task.attachments || []).map((att, i) => (
              <div key={i} className="flex items-center justify-between text-slate-600">
                <span className="truncate">{att.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateTask(
                      task.id,
                      { attachments: (task.attachments || []).filter((_, idx) => idx !== i) },
                      'Removed attachment'
                    )
                  }
                  className="text-slate-400 hover:text-rose-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newAttachmentName}
                onChange={(e) => setNewAttachmentName(e.target.value)}
                placeholder="Document name..."
                className="flex-1 border border-slate-200 rounded-lg px-2 py-1"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newAttachmentName.trim()) return;
                  const nextAtt = [
                    ...(task.attachments || []),
                    { name: newAttachmentName.trim(), size: '120 KB' }
                  ];
                  onUpdateTask(task.id, { attachments: nextAtt }, 'Attached document');
                  setNewAttachmentName('');
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-medium"
              >
                Attach
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// SLIDE-OUT TASK DETAIL DRAWER
// ============================================================================

export function TaskDetailDrawer({
  task,
  meetings,
  channels,
  currentUserName,
  onClose,
  onUpdateTask,
  onDeleteTask,
  onAddComment,
  onOpenChannel,
  onScheduleMeetingForTask
}) {
  const [commentDraft, setCommentDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState(task.status || 'To do');
  const [priorityDraft, setPriorityDraft] = useState(task.priority || 'Medium');
  const [progressDraft, setProgressDraft] = useState(task.progress || 0);

  useEffect(() => {
    setStatusDraft(task.status || 'To do');
    setPriorityDraft(task.priority || 'Medium');
    setProgressDraft(task.progress || 0);
  }, [task]);

  const relatedMeetings = useMemo(
    () => (meetings || []).filter((m) => m.taskId === task.id),
    [meetings, task.id]
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-[1px] flex justify-end"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="bg-white border-l border-slate-200 w-full max-w-lg h-full overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl text-xs"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {task.project || 'No group'}
            </p>
            <h2 className="text-base font-bold text-slate-900 break-words">{task.title}</h2>
            <p className="font-mono text-[11px] text-slate-500">
              Deadline: {formatDisplayDate(task.deadline)} · {formatTime12h(task.deadlineTime)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task drawer"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {(task.description || task.notes) && (
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Description
            </p>
            <p className="text-slate-700 leading-relaxed">
              {task.description || task.notes}
            </p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Status</label>
            <select
              value={statusDraft}
              onChange={(e) => {
                const nextStatus = e.target.value;
                setStatusDraft(nextStatus);
                onUpdateTask(task.id, { status: nextStatus }, `Changed status to ${nextStatus}`);
              }}
              className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 font-medium text-slate-800"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Priority</label>
            <select
              value={priorityDraft}
              onChange={(e) => {
                const nextPriority = e.target.value;
                setPriorityDraft(nextPriority);
                onUpdateTask(
                  task.id,
                  { priority: nextPriority },
                  `Set priority to ${nextPriority}`
                );
              }}
              className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 font-medium text-slate-800"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Progress %</label>
            <input
              type="number"
              min={0}
              max={100}
              value={progressDraft}
              onChange={(e) => {
                const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                setProgressDraft(val);
                onUpdateTask(task.id, { progress: val }, `Updated progress to ${val}%`);
              }}
              className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 font-mono text-slate-800"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onScheduleMeetingForTask}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-50 text-[#1D63ED] border border-blue-200 font-semibold hover:bg-blue-100/70"
          >
            <Video className="w-3.5 h-3.5" />
            <span>Schedule sync ({relatedMeetings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onDeleteTask(task)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-medium"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Comments ({(task.comments || []).length})
            </p>
            <button
              type="button"
              onClick={() => onOpenChannel(task.channelId || 'general', task.id)}
              className="inline-flex items-center gap-1.5 text-[#1D63ED] font-medium hover:underline"
            >
              <MessageSquare className="w-3.5 h-3.5" /> View channel
            </button>
          </div>
          <p className="text-[11px] text-slate-400">Discussion channel: # {task.title}</p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {(task.comments || []).length === 0 ? (
              <p className="text-slate-400">No comments yet.</p>
            ) : (
              (task.comments || []).map((c) => (
                <div
                  key={c.id}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">
                      {c.authorName || currentUserName}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {new Date(c.createdAt || Date.now()).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <p className="text-slate-700">{c.text}</p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!commentDraft.trim()) return;
              onAddComment(commentDraft.trim());
              setCommentDraft('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder="Write a quick note..."
              className="flex-1 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-[#1D63ED]"
            />
            <button
              type="submit"
              disabled={!commentDraft.trim()}
              className="px-3.5 py-2 rounded-xl bg-[#1D63ED] text-white font-semibold hover:bg-[#1E40AF] disabled:opacity-40 inline-flex items-center gap-1"
            >
              <span>Post</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
}

// ============================================================================
// MESSAGES & MEETINGS VIEW
// ============================================================================
