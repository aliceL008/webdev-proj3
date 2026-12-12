'use client';

import { useMemo } from 'react';
import { Sparkles, CalendarPlus, X, ChevronLeft, ChevronRight } from 'lucide-react';

const START_HOUR = 6;
const END_HOUR = 22;
const HOUR_HEIGHT = 56;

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

function parseLocalISODate(isoDate) {
  const [year, month, day] = (isoDate || getLocalISODate()).split('-').map(Number);
  return new Date(year, month - 1, day);
}

function toLocalISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(isoDate, amount) {
  const date = parseLocalISODate(isoDate);
  date.setDate(date.getDate() + amount);
  return toLocalISODate(date);
}

function formatTime12h(time24) {
  if (!time24) return '5:00 PM';
  const [hour, minute] = time24.split(':').map(Number);
  if (Number.isNaN(hour)) return time24;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute || 0).padStart(2, '0')} ${suffix}`;
}

function timeToMinutes(time24) {
  const [hours, minutes] = (time24 || '17:00').split(':').map(Number);
  return (Number.isFinite(hours) ? hours : 17) * 60 + (Number.isFinite(minutes) ? minutes : 0);
}

function formatHour(hour) {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12} ${suffix}`;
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
    const firstDay = parseLocalISODate(anchorDate);
    firstDay.setDate(firstDay.getDate() - firstDay.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(firstDay);
      date.setDate(firstDay.getDate() + i);
      return toLocalISODate(date);
    });
  }, [anchorDate]);

  const weekLabel = `${parseLocalISODate(weekDays[0]).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric'
  })} – ${parseLocalISODate(weekDays[6]).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  })}`;

  const scheduledTasks = tasks.filter((t) => t.status !== 'Done');

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Previous week"
            title="Previous week"
            onClick={() => setAnchorDate(addDays(anchorDate, -7))}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate(getLocalISODate())}
            className="px-3 h-9 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Today
          </button>
          <button
            type="button"
            aria-label="Next week"
            title="Next week"
            onClick={() => setAnchorDate(addDays(anchorDate, 7))}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <h2 className="text-sm font-semibold text-slate-800" aria-live="polite">{weekLabel}</h2>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <div className="min-w-[1120px]">
          <div className="grid grid-cols-[4.5rem_repeat(7,minmax(0,1fr))] border-b border-slate-200 bg-white">
            <div className="flex items-end justify-center pb-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Local
            </div>
            {weekDays.map((dayISO) => {
              const dayDate = parseLocalISODate(dayISO);
              const isToday = dayISO === getLocalISODate();
              const isSelected = dayISO === anchorDate;
              return (
                <button
                  key={dayISO}
                  type="button"
                  onClick={() => setAnchorDate(dayISO)}
                  className={`m-1.5 min-h-[76px] rounded-xl border px-3 py-2 text-left transition-colors ${
                    isSelected || isToday
                      ? 'border-blue-200 bg-blue-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    {dayDate.toLocaleDateString('en-US', { weekday: 'short' })}
                  </span>
                  <span className={`mt-1 block text-2xl leading-none font-bold ${isToday ? 'text-[#1D63ED]' : 'text-slate-800'}`}>
                    {dayDate.getDate()}
                  </span>
                  {isToday && <span className="mt-1 block text-[10px] font-semibold text-[#1D63ED]">Today</span>}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-[4.5rem_repeat(7,minmax(0,1fr))]">
            <div className="relative">
              {Array.from({ length: END_HOUR - START_HOUR }, (_, index) => {
                const hour = START_HOUR + index;
                return (
                  <div
                    key={hour}
                    className="border-b border-slate-100 pr-2 text-right text-[10px] font-medium text-slate-500"
                    style={{ height: HOUR_HEIGHT }}
                  >
                    <span className="relative -top-2.5 bg-white pl-1">{formatHour(hour)}</span>
                  </div>
                );
              })}
            </div>

            {weekDays.map((dayISO) => {
          const dayTasks = scheduledTasks.filter(
            (t) => (t.scheduledDate || t.deadline) === dayISO
          );
          const dayMeetings = meetings.filter((m) => m.date === dayISO);
              const totalHeight = (END_HOUR - START_HOUR) * HOUR_HEIGHT;
              const events = [
                ...dayMeetings.map((meeting) => ({
                  ...meeting,
                  type: 'meeting',
                  time: meeting.startTime || '10:00',
                  duration: meeting.endTime
                    ? Math.max(15, timeToMinutes(meeting.endTime) - timeToMinutes(meeting.startTime || '10:00'))
                    : 60
                })),
                ...dayTasks.map((task) => ({
                  ...task,
                  type: 'task',
                  time: task.scheduledTime || task.deadlineTime || '17:00',
                  duration: Math.max(30, Number(task.durationMinutes) || 45)
                }))
              ].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));

              const laneEnds = [];
              const positionedEvents = events.map((event) => {
                const start = timeToMinutes(event.time);
                let lane = laneEnds.findIndex((end) => end <= start);
                if (lane === -1) lane = laneEnds.length;
                laneEnds[lane] = start + event.duration;
                return { ...event, start, lane };
              });
              const laneCount = Math.max(1, laneEnds.length);

          return (
            <div
              key={dayISO}
              className="relative border-l border-slate-200"
              style={{ height: totalHeight }}
            >
              {Array.from({ length: END_HOUR - START_HOUR }, (_, index) => {
                const hour = START_HOUR + index;
                return (
                  <button
                    key={hour}
                    type="button"
                    aria-label={`Schedule a meeting on ${formatDisplayDate(dayISO)} at ${formatHour(hour)}`}
                    onClick={() => onOpenNewMeeting(dayISO, `${String(hour).padStart(2, '0')}:00`)}
                    className="absolute left-0 right-0 border-b border-slate-100 hover:bg-blue-50/30"
                    style={{ top: index * HOUR_HEIGHT, height: HOUR_HEIGHT }}
                  />
                );
              })}

              {positionedEvents.map((event) => {
                const rawTop = ((event.start - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                const top = Math.max(0, Math.min(totalHeight - 34, rawTop));
                const height = Math.max(34, Math.min(140, (event.duration / 60) * HOUR_HEIGHT));
                const width = 100 / laneCount;
                const left = width * event.lane;
                const eventLabel = `${formatTime12h(event.time)} · ${event.title}`;
                const cardClass = event.type === 'meeting'
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-950 hover:bg-indigo-100'
                  : 'bg-blue-50 border-blue-200 text-slate-800 hover:bg-blue-100';
                const eventContent = (
                  <>
                    <span className="block truncate font-semibold">{event.title}</span>
                    <span className="mt-0.5 block truncate text-[10px] opacity-75">
                      {formatTime12h(event.time)}{event.type === 'task' ? ` · ${event.priority || 'Medium'}` : ''}
                    </span>
                  </>
                );

                return event.type === 'task' ? (
                  <button
                    key={`${event.type}-${event.id}`}
                    type="button"
                    title={eventLabel}
                    onClick={() => onOpenTask(event.id)}
                    className={`absolute z-10 overflow-hidden rounded-md border px-1.5 py-1 text-left text-[10px] leading-tight shadow-sm ${cardClass}`}
                    style={{ top, height, left: `calc(${left}% + 2px)`, width: `calc(${width}% - 4px)` }}
                  >
                    {eventContent}
                  </button>
                ) : (
                  <div
                    key={`${event.type}-${event.id}`}
                    title={eventLabel}
                    className={`absolute z-10 overflow-hidden rounded-md border px-1.5 py-1 text-[10px] leading-tight shadow-sm ${cardClass}`}
                    style={{ top, height, left: `calc(${left}% + 2px)`, width: `calc(${width}% - 4px)` }}
                  >
                    {eventContent}
                  </div>
                );
              })}
            </div>
          );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

