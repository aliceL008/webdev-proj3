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

export function MessagesAndMeetingsView({
  workspaceName,
  members,
  currentMember,
  tasks,
  meetings,
  messages,
  channels,
  activeChannelId,
  setActiveChannelId,
  messageDraft,
  setMessageDraft,
  attachedTaskRefId,
  setAttachedTaskRefId,
  showTaskPickerInChat,
  setShowTaskPickerInChat,
  onCreateChannel,
  onSendMessage,
  onOpenTask,
  onOpenNewMeeting
}) {
  const [newChannelName, setNewChannelName] = useState('');
  const [showNewChannelForm, setShowNewChannelForm] = useState(false);
  const channelList = channels || [];
  const selectedChannel = channelList.find((channel) => channel.id === activeChannelId);
  const isAssistant = activeChannelId === 'assistant';

  const channelMessages = useMemo(
    () => (messages || []).filter((m) => (m.channelId || 'general') === activeChannelId),
    [messages, activeChannelId]
  );

  const attachedTask = useMemo(
    () => (tasks || []).find((t) => t.id === attachedTaskRefId) || null,
    [tasks, attachedTaskRefId]
  );

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
      <aside className="lg:col-span-4 bg-white border border-slate-200/90 rounded-2xl p-4 space-y-5 shadow-2xs h-fit">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Channels
            </p>
            <button
              type="button"
              onClick={() => setShowNewChannelForm((shown) => !shown)}
              className="inline-flex items-center gap-1 text-[#1D63ED] font-semibold hover:underline"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          {showNewChannelForm && (
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                const created = await onCreateChannel(newChannelName);
                if (created) {
                  setNewChannelName('');
                  setShowNewChannelForm(false);
                }
              }}
              className="flex items-center gap-1.5 px-1"
            >
              <input
                autoFocus
                value={newChannelName}
                onChange={(event) => setNewChannelName(event.target.value)}
                placeholder="Channel name"
                aria-label="Channel name"
                maxLength={40}
                className="min-w-0 flex-1 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#1D63ED]"
              />
              <button
                type="submit"
                disabled={!newChannelName.trim()}
                className="px-2.5 py-1.5 rounded-lg bg-[#1D63ED] text-white font-semibold disabled:opacity-40"
              >
                Create
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveChannelId('assistant');
              setAttachedTaskRefId('');
            }}
            className={`w-full text-left px-3 py-2 rounded-xl font-medium transition-colors inline-flex items-center gap-2 ${
              isAssistant ? 'bg-violet-50 text-violet-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Cadence AI
          </button>

          <div className="pt-2 space-y-0.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-3 pb-1">
              {workspaceName || 'Workspace'}
            </p>
            {channelList.map((channel) => (
              <button
                key={channel.id}
                type="button"
                onClick={() => {
                  setActiveChannelId(channel.id);
                  setAttachedTaskRefId('');
                }}
                className={`w-full text-left px-3 py-2 rounded-xl font-medium transition-colors ${
                  activeChannelId === channel.id
                    ? 'bg-blue-50 text-[#1D63ED] font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                # {channel.name}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Upcoming Meetings ({meetings.length})
            </p>
            <button
              type="button"
              onClick={onOpenNewMeeting}
              className="text-[#1D63ED] font-semibold hover:underline"
            >
              + New
            </button>
          </div>

          {meetings.length === 0 ? (
            <p className="text-slate-400 px-1">No meetings scheduled yet.</p>
          ) : (
            meetings.map((mtg) => (
              <div
                key={mtg.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1"
              >
                <p className="font-semibold text-slate-900">{mtg.title}</p>
                <p className="font-mono text-[11px] text-slate-500">
                  {formatDisplayDate(mtg.date)} · {formatTime12h(mtg.startTime)}
                </p>
              </div>
            ))
          )}
        </div>
      </aside>

      <section className="lg:col-span-8 bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-2xs min-h-[420px]">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h1 className="text-sm font-semibold text-slate-900">
              {isAssistant ? 'Cadence AI' : `# ${selectedChannel?.name || 'general'}`}
            </h1>
            <p className="text-slate-500 text-[11px]">
              {isAssistant
                ? 'Ask for help with planning, tasks, and team workflows.'
                : `${members.length} workspace members · Posting as ${currentMember?.name || 'My Account'}`}
            </p>
          </div>
          {!isAssistant && (
            <button
              type="button"
              onClick={onOpenNewMeeting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D63ED] text-white font-medium hover:bg-[#1E40AF]"
            >
              <Video className="w-3.5 h-3.5" />
              <span>Schedule sync</span>
            </button>
          )}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto max-h-[340px] pr-1">
          {channelMessages.length === 0 ? (
            <p className="text-slate-400 py-8 text-center">
              No messages in this channel yet. Start a thread below.
            </p>
          ) : (
            channelMessages.map((msg) => {
              const refTask = msg.taskRefId
                ? (tasks || []).find((t) => t.id === msg.taskRefId)
                : null;
              return (
                <div
                  key={msg.id}
                  className={`p-3 rounded-xl border space-y-1.5 ${
                    msg.senderId === 'cadence-ai'
                      ? 'bg-violet-50 border-violet-100'
                      : 'bg-slate-50 border-slate-200/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{msg.senderName}</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  {msg.text && <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
                  {refTask && (
                    <button
                      type="button"
                      onClick={() => onOpenTask(refTask.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-[#1D63ED] border border-blue-200/80 font-medium hover:bg-blue-100/70"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{refTask.title}</span>
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSendMessage();
            setShowTaskPickerInChat(false);
          }}
          className="border-t border-slate-100 pt-3 space-y-2"
        >
          {!isAssistant && attachedTask && (
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-blue-50 text-[#1D63ED] border border-blue-200">
              <span className="font-medium">Linked task: {attachedTask.title}</span>
              <button
                type="button"
                onClick={() => setAttachedTaskRefId('')}
                className="text-blue-500 hover:text-rose-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!isAssistant && showTaskPickerInChat && (
            <select
              value={attachedTaskRefId}
              onChange={(e) => setAttachedTaskRefId(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-1.5 bg-slate-50 text-slate-800"
            >
              <option value="">Select a task to reference...</option>
              {(tasks || []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.project})
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-2">
            {!isAssistant && <button
              type="button"
              onClick={() => setShowTaskPickerInChat((prev) => !prev)}
              title="Reference a task"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <Link2 className="w-4 h-4" />
            </button>}
            <input
              type="text"
              value={messageDraft}
              onChange={(e) => setMessageDraft(e.target.value)}
              placeholder={isAssistant ? 'Ask Cadence AI...' : 'Send a message to the channel...'}
              className="flex-1 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-[#1D63ED]"
            />
            <button
              type="submit"
              disabled={!messageDraft.trim() && (!attachedTaskRefId || isAssistant)}
              className="px-4 py-2 rounded-xl bg-[#1D63ED] text-white font-semibold hover:bg-[#1E40AF] disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              <span>{isAssistant ? 'Ask' : 'Send'}</span>
              {isAssistant ? <Sparkles className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

// ============================================================================
// OVERVIEW DASHBOARD VIEW (MAIN LANDING PAGE: DUE TODAY BY TIME + UPCOMING WEEKS)
// ============================================================================
