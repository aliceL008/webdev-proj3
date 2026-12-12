'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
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

export function TeamAvailabilityView({
  workspaces,
  activeWorkspace,
  onSelectWorkspace,
  newWorkspaceName,
  setNewWorkspaceName,
  onCreateWorkspace,
  members,
  currentMember,
  tasks,
  inviteEmail,
  setInviteEmail,
  inviteName,
  setInviteName,
  inviteRole,
  setInviteRole,
  onInviteCollaborator,
  onOpenGuestPortal,
  onScheduleAtSlot
}) {
  const [selectedGroupFilter, setSelectedGroupFilter] = useState('all');
  const [generatedInviteLink, setGeneratedInviteLink] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const groupNames = useMemo(() => {
    const names = new Set();
    tasks.forEach((t) => {
      if (t.project) names.add(t.project);
    });
    return Array.from(names);
  }, [tasks]);

  useEffect(() => {
    if (selectedGroupFilter !== 'all' && !groupNames.includes(selectedGroupFilter)) {
      setSelectedGroupFilter('all');
    }
  }, [groupNames, selectedGroupFilter]);

  const workspaceTasks = useMemo(() => {
    if (selectedGroupFilter === 'all') return tasks;
    return tasks.filter((t) => t.project === selectedGroupFilter);
  }, [tasks, selectedGroupFilter]);

  const handleCreateInviteLink = (e) => {
    e.preventDefault();
    const wsSlug = (activeWorkspace?.id || 'ws-main').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const cleanEmail = inviteEmail.trim();
    if (cleanEmail) {
      onInviteCollaborator();
      const encoded = encodeURIComponent(cleanEmail);
      setGeneratedInviteLink(`https://cadence.app/join/${wsSlug}?email=${encoded}`);
    } else {
      setGeneratedInviteLink(`https://cadence.app/join/${wsSlug}?invite=reusable`);
    }
    setCopiedInvite(false);
  };

  const handleCopyInviteLink = () => {
    if (!generatedInviteLink) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(generatedInviteLink).catch(() => {});
    }
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 1800);
  };

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Collaborators & Workspaces
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Invite teammates into{' '}
            <strong className="font-semibold text-slate-800">
              {activeWorkspace?.name || 'My Workspace'}
            </strong>
            . Once they accept, they can edit tasks, comment, and receive group alerts when
            deadlines change.
          </p>
        </div>

        <div className="flex flex-col items-stretch sm:items-end gap-2 text-xs">
          <div className="flex items-center justify-end gap-2">
            <label className="text-slate-400">Active workspace:</label>
            <select
              value={activeWorkspace?.id || 'ws-main'}
              onChange={(e) => onSelectWorkspace(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-medium text-slate-800 focus:outline-none focus:border-[#1D63ED]"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold text-slate-700">Add a new workspace</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onCreateWorkspace();
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                placeholder="Workspace name"
                aria-label="New workspace name"
                className="w-44 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1D63ED]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#1D63ED] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Create</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Top 2x2 Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form
          onSubmit={handleCreateInviteLink}
          className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 shadow-2xs"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <UserPlus className="w-4 h-4 text-[#1D63ED]" />
            <h2>Invite collaborators</h2>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              Teammate email (optional)
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="Leave blank for a reusable group invite link"
                className="flex-1 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1D63ED]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1D63ED] text-white text-xs font-semibold hover:bg-[#1E40AF] transition-colors shrink-0"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Create invite link</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <input
              type="text"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Name (optional)"
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1D63ED]"
            />
            <input
              type="text"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              placeholder="Role (e.g. Designer)"
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1D63ED]"
            />
          </div>

          {generatedInviteLink && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
              <span className="font-mono text-[11px] text-slate-600 truncate">
                {generatedInviteLink}
              </span>
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="inline-flex items-center gap-1 text-[#1D63ED] font-semibold shrink-0 hover:underline"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedInvite ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          )}
        </form>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 shadow-2xs text-xs">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Users className="w-4 h-4 text-[#1D63ED]" />
            <h2>Workspace members ({members.length})</h2>
          </div>

          <div className="divide-y divide-slate-100">
            {members.map((m) => {
              const openCount = tasks.filter(
                (t) => t.status !== 'Done' && (t.assignees || []).includes(m.id)
              ).length;
              return (
                <div
                  key={m.id}
                  className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {m.id === currentMember?.id ? currentMember.name : m.name}{' '}
                      {m.id === currentMember?.id && <span className="font-normal text-slate-400">(you)</span>}
                    </p>
                    <p className="text-slate-500 truncate">
                      {m.id === currentMember?.id ? currentMember.email : m.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-slate-400 font-mono text-[11px]">{openCount} open</span>
                    <span className="px-2.5 py-0.5 rounded-lg border border-slate-200 text-slate-700 font-medium text-[11px]">
                      {m.id === currentMember?.id ? 'Owner' : m.status === 'invited' ? 'Guest' : 'Member'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Collaborator Responsibilities Scoped to Selected Workspace / Group */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            COLLABORATOR RESPONSIBILITIES ({members.length}) —{' '}
            {selectedGroupFilter === 'all'
              ? activeWorkspace?.name || 'All Groups'
              : selectedGroupFilter}
          </h2>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setSelectedGroupFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                selectedGroupFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              All groups
            </button>
            {groupNames.map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setSelectedGroupFilter(grp)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  selectedGroupFilter === grp
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {grp}
              </button>
            ))}
            {groupNames.length === 0 && (
              <span className="text-slate-400 px-2 py-1">
                No groups yet — add a group to a task to create one.
              </span>
            )}
          </div>
        </div>

        <section className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 shadow-2xs text-xs">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Bell className="w-4 h-4 text-[#1D63ED]" />
            <h3>Recent group alerts</h3>
          </div>
          <div className="space-y-2.5">
            {workspaceTasks
              .flatMap((t) =>
                (t.history || []).map((h) => ({
                  id: `${t.id}-${h.id}`,
                  actor: h.actor || 'Team member',
                  action: h.action || h.detail || 'Updated task',
                  taskTitle: t.title,
                  timestamp: h.timestamp || Date.now()
                }))
              )
              .sort((a, b) => b.timestamp - a.timestamp)
              .slice(0, 2)
              .map((item) => (
                <div key={item.id} className="pt-2 border-t border-slate-100">
                  <p className="text-slate-700">
                    <span className="font-semibold text-slate-900">{item.actor}</span>{' '}
                    {item.action.toLowerCase()} ·{' '}
                    <span className="text-slate-500">{item.taskTitle}</span>
                  </p>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    {new Date(item.timestamp).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric'
                    })}
                    ,{' '}
                    {new Date(item.timestamp).toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              ))}
            {workspaceTasks.every((task) => !(task.history || []).length) && (
              <p className="text-slate-400">No group activity yet.</p>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {members.map((m) => {
            const isCurrentMember = m.id === currentMember?.id;
            const memberName = isCurrentMember ? currentMember.name : m.name;
            const memberEmail = isCurrentMember ? currentMember.email : m.email;
            const assignedTasks = workspaceTasks.filter(
              (t) => t.status !== 'Done' && (t.assignees || []).includes(m.id)
            );
            const initials = (memberName || '?')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join('');

            return (
              <div
                key={m.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between gap-4 text-xs shadow-2xs"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 font-semibold text-xs inline-flex items-center justify-center shrink-0">
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {memberName}
                          </span>
                          {m.status === 'invited' && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-medium">
                              Guest Invite
                            </span>
                          )}
                        </div>
                        <p className="text-slate-500 truncate mt-0.5">
                          {isCurrentMember ? 'Owner' : m.role} · {memberEmail}
                        </p>
                      </div>
                    </div>

                    <span className="text-slate-500 font-medium shrink-0">
                      {assignedTasks.length} active
                    </span>
                  </div>

                  {assignedTasks.length > 0 && (
                    <div className="space-y-1.5">
                      {assignedTasks.map((t) => (
                        <div
                          key={t.id}
                          className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3"
                        >
                          <span className="text-slate-800 font-medium truncate">{t.title}</span>
                          <span className="text-slate-400 shrink-0">
                            {formatDisplayDate(t.deadline)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-slate-500">
                  <span>
                    Hours: {m.workStart || '09:00'}–{m.workEnd || '17:30'}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onScheduleAtSlot(getLocalISODate(0), '11:00', [m.id])}
                      className="text-slate-600 hover:text-slate-900 font-medium"
                    >
                      Book Sync
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenGuestPortal(m)}
                      className="text-[#1D63ED] hover:underline font-semibold inline-flex items-center gap-1"
                    >
                      <span>Guest view</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function GuestCollaboratorPortalModal({ member, tasks, onClose, onUpdateTask }) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-[1px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-5 space-y-4 text-xs shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Guest Collaborator View — {member.name}
            </h3>
            <p className="text-slate-500">No-account lightweight task response link</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          {tasks.length === 0 ? (
            <p className="text-slate-400">No tasks currently assigned to {member.name}.</p>
          ) : (
            tasks.map((t) => (
              <div
                key={t.id}
                className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-slate-900">{t.title}</p>
                  <p className="text-slate-500">Due {formatDisplayDate(t.deadline)}</p>
                </div>
                <select
                  value={t.status}
                  onChange={(e) => onUpdateTask(t.id, { status: e.target.value })}
                  className="border border-slate-200 rounded-lg px-2 py-1 font-medium"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// DEDICATED FULL-PAGE TASK DETAIL VIEW (WITH BREADCRUMB: GROUP > TASKS > TASK)
// ============================================================================
