'use client';

import { useMemo } from 'react';
import { Sparkles, CalendarPlus, X } from 'lucide-react';

function getLocalISODate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return 'No date';
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });
}

function formatTime12h(time24) {
  if (!time24) return '5:00 PM';
  const [hour, minute] = time24.split(':').map(Number);
  if (Number.isNaN(hour)) return time24;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute || 0).padStart(2, '0')} ${suffix}`;
}

export default function CalendarWorkspaceView({
  tasks,
  meetings,
  anchorDate,
  setAnchorDate,
  onOpenTask,
  onOpenNewMeeting,
  onRunSmartSchedule,
  showSmartAssistant,
  setShowSmartAssistant,
  recommendations,
  onApplyRecommendation
}) {
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => getLocalISODate(i));
  }, []);

  const scheduledTasks = tasks.filter((t) => t.status !== 'Done');

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Calendar & Smart Schedule</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Coordinate task deadlines, time blocks, and team syncs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRunSmartSchedule}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-50 text-[#1D63ED] border border-blue-200 text-xs font-semibold hover:bg-blue-100/70"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Smart Schedule</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenNewMeeting(anchorDate)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D63ED] text-white text-xs font-medium hover:bg-[#1E40AF]"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Schedule Meeting</span>
          </button>
        </div>
      </div>

      {showSmartAssistant && (
        <div className="bg-white border border-blue-200 rounded-2xl p-4 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D63ED]">
              <Sparkles className="w-4 h-4" />
              <span>Recommended Schedule Blocks ({recommendations.length})</span>
            </div>
            <button
              type="button"
              onClick={() => setShowSmartAssistant(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {recommendations.length === 0 ? (
            <p className="text-xs text-slate-500">All active tasks already have scheduled slots.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{rec.taskTitle}</p>
                    <p className="text-slate-500 mt-0.5">{rec.reason}</p>
                    <p className="text-[#1D63ED] font-medium mt-1">
                      {formatDisplayDate(rec.suggestedDate)} · {formatTime12h(rec.suggestedTime)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyRecommendation(rec)}
                    className="px-3 py-1.5 rounded-lg bg-[#1D63ED] text-white font-medium hover:bg-[#1E40AF] shrink-0"
                  >
                    Accept
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
        {weekDays.map((dayISO) => {
          const dayTasks = scheduledTasks.filter(
            (t) => (t.scheduledDate || t.deadline) === dayISO
          );
          const dayMeetings = meetings.filter((m) => m.date === dayISO);
          const isToday = dayISO === getLocalISODate(0);

          return (
            <div
              key={dayISO}
              onClick={() => setAnchorDate(dayISO)}
              className={`bg-white border rounded-2xl p-3 min-h-[240px] flex flex-col gap-2 ${
                isToday ? 'border-[#1D63ED] ring-1 ring-blue-100' : 'border-slate-200/90'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span
                  className={`text-xs font-semibold ${
                    isToday ? 'text-[#1D63ED]' : 'text-slate-700'
                  }`}
                >
                  {formatDisplayDate(dayISO)}
                </span>
                {isToday && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-[#1D63ED]">
                    Today
                  </span>
                )}
              </div>

              <div className="space-y-1.5 flex-1">
                {dayMeetings.map((m) => (
                  <div
                    key={m.id}
                    className="p-2 rounded-lg bg-indigo-50/80 border border-indigo-200/80 text-[11px]"
                  >
                    <p className="font-semibold text-indigo-950 truncate">{m.title}</p>
                    <p className="text-indigo-600">{formatTime12h(m.startTime)}</p>
                  </div>
                ))}

                {dayTasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenTask(t.id);
                    }}
                    className="w-full text-left p-2 rounded-lg bg-slate-50 hover:bg-blue-50/60 border border-slate-200/80 text-[11px] space-y-0.5 transition-colors"
                  >
                    <p className="font-medium text-slate-800 line-clamp-2">{t.title}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span>{formatTime12h(t.scheduledTime || t.deadlineTime)}</span>
                      <span className="font-medium">{t.priority}</span>
                    </div>
                  </button>
                ))}

                {dayMeetings.length === 0 && dayTasks.length === 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenNewMeeting(dayISO);
                    }}
                    className="w-full py-6 text-[11px] text-slate-300 hover:text-slate-500 text-center"
                  >
                    + Add sync
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

