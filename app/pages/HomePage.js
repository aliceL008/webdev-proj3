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
const DEFAULT_PROJECTS = ['Product Core', 'Operations', 'Design & Brand', 'Engineering'];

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

export function HomeDashboardView({ tasks, meetings, currentMember, onOpenTaskDetail, onNavigate }) {
  const openTasks = useMemo(() => tasks.filter((t) => t.status !== 'Done'), [tasks]);
  const todayISO = getLocalISODate(0);

  const dueTodayGroups = useMemo(() => {
    const todayTasks = openTasks
      .filter((t) => t.deadline === todayISO)
      .sort((a, b) => (a.deadlineTime || '23:59').localeCompare(b.deadlineTime || '23:59'));

    const groups = [];
    todayTasks.forEach((task) => {
      const timeKey = task.deadlineTime || '17:00';
      const label = `${formatDisplayDate(todayISO)} · ${formatTime12h(timeKey)}`;
      const existing = groups.find((g) => g.key === timeKey);
      if (existing) {
        existing.tasks.push(task);
      } else {
        groups.push({ key: timeKey, label, tasks: [task] });
      }
    });
    return groups;
  }, [openTasks, todayISO]);

  const upcomingGroups = useMemo(() => {
    const futureTasks = openTasks
      .filter((t) => t.deadline && t.deadline > todayISO)
      .sort((a, b) => {
        if (a.deadline !== b.deadline) return a.deadline.localeCompare(b.deadline);
        return (a.deadlineTime || '23:59').localeCompare(b.deadlineTime || '23:59');
      });

    const groups = [];
    futureTasks.forEach((task) => {
      const existing = groups.find((g) => g.date === task.deadline);
      if (existing) {
        existing.tasks.push(task);
      } else {
        groups.push({
          date: task.deadline,
          label: formatDisplayDate(task.deadline),
          tasks: [task]
        });
      }
    });
    return groups;
  }, [openTasks, todayISO]);

  const todayCount = useMemo(
    () => dueTodayGroups.reduce((sum, g) => sum + g.tasks.length, 0),
    [dueTodayGroups]
  );
  const upcomingCount = useMemo(
    () => upcomingGroups.reduce((sum, g) => sum + g.tasks.length, 0),
    [upcomingGroups]
  );

  return (
    <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Overview — {currentMember?.name || 'Workspace'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {todayCount} due today · {upcomingCount} in upcoming weeks · {meetings.length} meetings
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('tasks')}
          className="text-xs font-semibold text-[#1D63ED] hover:underline"
        >
          All tasks →
        </button>
      </div>

      {/* DUE TODAY SECTION */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              DUE TODAY ({todayCount})
            </h2>
            <span className="font-mono text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-blue-50 text-[#1D63ED] border border-blue-200/80">
              {formatDisplayDate(todayISO)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="text-xs font-semibold text-[#1D63ED] hover:underline"
          >
            All
          </button>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100 shadow-2xs overflow-hidden">
          {dueTodayGroups.length === 0 ? (
            <p className="p-5 text-xs text-slate-400">No tasks due today.</p>
          ) : (
            dueTodayGroups.map((group) => (
              <div key={group.key} className="divide-y divide-slate-100">
                <div className="px-4 py-2 bg-slate-50/80 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-slate-700">
                    {group.label}
                  </span>
                  <span className="font-mono text-xs text-slate-400">{group.tasks.length}</span>
                </div>
                {group.tasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => onOpenTaskDetail(task.id)}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
                    <div className="space-y-1.5 min-w-[220px]">
                      <p className="text-sm font-semibold text-slate-900">{task.title}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#1D63ED] bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-md">
                          <Clock className="w-3.5 h-3.5" />
                          {formatDisplayDate(task.deadline)} · {formatTime12h(task.deadlineTime)}
                        </span>
                        <span className="text-slate-500">{task.project}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`px-2.5 py-1 rounded-md border font-medium ${
                          PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                        }`}
                      >
                        {task.priority}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-md border font-medium ${
                          STATUS_STYLES[task.status] || STATUS_STYLES['To do']
                        }`}
                      >
                        {task.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      </section>

      {/* UPCOMING TASKS — FOLLOWING WEEKS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            UPCOMING TASKS — FOLLOWING WEEKS ({upcomingCount})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="text-xs font-semibold text-[#1D63ED] hover:underline"
          >
            All
          </button>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100 shadow-2xs overflow-hidden">
          {upcomingGroups.length === 0 ? (
            <p className="p-5 text-xs text-slate-400">No upcoming tasks scheduled.</p>
          ) : (
            upcomingGroups.map((group) => (
              <div key={group.date} className="divide-y divide-slate-100">
                <div className="px-4 py-2 bg-slate-50/80 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-slate-700">
                    {group.label}
                  </span>
                  <span className="font-mono text-xs text-slate-400">{group.tasks.length}</span>
                </div>
                {group.tasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => onOpenTaskDetail(task.id)}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
                    <div className="space-y-1 min-w-[220px]">
                      <p className="text-sm font-semibold text-slate-900">{task.title}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-mono font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          {formatDisplayDate(task.deadline)} · {formatTime12h(task.deadlineTime)}
                        </span>
                        <span className="text-slate-500">{task.project}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`px-2.5 py-1 rounded-md border font-medium ${
                          PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                        }`}
                      >
                        {task.priority}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-md border font-medium ${
                          STATUS_STYLES[task.status] || STATUS_STYLES['To do']
                        }`}
                      >
                        {task.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

// ============================================================================
// NOTIFICATIONS & SETTINGS VIEWS
// ============================================================================
