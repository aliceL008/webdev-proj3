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

export function NotificationsView({
  notifications,
  filter,
  setFilter,
  onMarkRead,
  onMarkAllRead,
  onOpenTask
}) {
  const visibleNotifications = useMemo(() => {
    const list = Array.isArray(notifications) ? notifications : [];
    if (filter === 'unread') return list.filter((n) => !n.read);
    return list;
  }, [notifications, filter]);

  return (
    <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Notifications</h1>
          <p className="text-slate-500 mt-0.5">
            Deadline reminders and workspace activity alerts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-medium ${
              filter === 'all'
                ? 'bg-blue-50 text-[#1D63ED]'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`px-3 py-1.5 rounded-lg font-medium ${
              filter === 'unread'
                ? 'bg-blue-50 text-[#1D63ED]'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Unread
          </button>
          {typeof onMarkAllRead === 'function' && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium"
            >
              Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-2xl divide-y divide-slate-100 shadow-2xs">
        {visibleNotifications.length === 0 ? (
          <p className="p-6 text-slate-400 text-center">No notifications to display.</p>
        ) : (
          visibleNotifications.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                if (typeof onMarkRead === 'function') onMarkRead(item.id);
                if (item.taskId && typeof onOpenTask === 'function') onOpenTask(item.taskId);
              }}
              className={`p-4 flex items-start justify-between gap-3 cursor-pointer hover:bg-slate-50/80 ${
                item.read ? 'opacity-75' : 'bg-blue-50/20'
              }`}
            >
              <div className="space-y-1">
                <p className="font-semibold text-slate-900">{item.title || 'Workspace alert'}</p>
                {item.body && <p className="text-slate-600">{item.body}</p>}
              </div>
              {!item.read && (
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1D63ED] border border-blue-200 text-[11px] font-medium shrink-0">
                  New
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
