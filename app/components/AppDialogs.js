'use client';

import { Search, X } from 'lucide-react';
import { GuestCollaboratorPortalModal } from '../pages/TeamPage';
import { TaskDetailDrawer } from '../pages/TaskDetailPage';

export default function AppDialogs({
  selectedTask,
  activeView,
  meetings,
  currentMember,
  setSelectedTaskId,
  handleUpdateTask,
  handleDeleteTask,
  handleAddComment,
  setMeetingModalState,
  guestPortalMember,
  tasks,
  setGuestPortalMember,
  showJumpModal,
  setShowJumpModal,
  jumpQuery,
  setJumpQuery,
  primaryNavItems,
  openTaskDetailPage,
  setActiveView,
  meetingModalState,
  handleCreateMeeting,
  members,
  getLocalISODate
}) {
  return (
    <>
      {selectedTask && activeView !== 'taskDetail' && (
        <TaskDetailDrawer
          task={selectedTask}
          meetings={meetings}
          currentUserName={currentMember.name}
          onClose={() => setSelectedTaskId(null)}
          onUpdateTask={handleUpdateTask}
          onDeleteTask={handleDeleteTask}
          onAddComment={(txt) => handleAddComment(selectedTask.id, txt)}
          onScheduleMeetingForTask={() =>
            setMeetingModalState({
              date: selectedTask.deadline || getLocalISODate(0),
              startTime: '11:00',
              taskId: selectedTask.id,
              title: `Sync: ${selectedTask.title}`
            })
          }
        />
      )}

      {guestPortalMember && (
        <GuestCollaboratorPortalModal
          member={guestPortalMember}
          tasks={tasks.filter((t) => (t.assignees || []).includes(guestPortalMember.id))}
          onClose={() => setGuestPortalMember(null)}
          onUpdateTask={handleUpdateTask}
        />
      )}

      {showJumpModal && (
        <div
          onClick={() => setShowJumpModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-[1px] flex items-start justify-center pt-20 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden"
          >
            <div className="p-3 border-b border-slate-100 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                autoFocus
                type="text"
                value={jumpQuery}
                onChange={(e) => setJumpQuery(e.target.value)}
                placeholder="Jump to view or task..."
                className="flex-1 text-sm focus:outline-none"
              />
            </div>
            <div className="max-h-72 overflow-y-auto p-2 space-y-1 text-xs">
              {primaryNavItems
                .filter((item) => item.label.toLowerCase().includes(jumpQuery.toLowerCase()))
                .map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveView(item.id);
                      setShowJumpModal(false);
                      setJumpQuery('');
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 font-medium text-slate-700 flex items-center justify-between"
                  >
                    <span>Go to {item.label}</span>
                    <span className="text-[10px] text-slate-400">View</span>
                  </button>
                ))}
              {tasks
                .filter((t) => t.title.toLowerCase().includes(jumpQuery.toLowerCase()))
                .slice(0, 6)
                .map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      openTaskDetailPage(t.id, activeView);
                      setShowJumpModal(false);
                      setJumpQuery('');
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-blue-50 text-slate-800 flex items-center justify-between"
                  >
                    <span className="truncate">{t.title}</span>
                    <span className="text-[10px] text-slate-400 ml-2">{t.project}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {meetingModalState && (
        <div
          onClick={() => setMeetingModalState(null)}
          className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const start = fd.get('startTime') || '10:00';
              const [h, m] = String(start).split(':');
              const end = `${String((Number(h) + 1) % 24).padStart(2, '0')}:${m || '00'}`;
              const selectedAttendees = fd.getAll('attendees').map(String);
              handleCreateMeeting({
                title: fd.get('title') || 'Team Sync',
                date: fd.get('date') || getLocalISODate(0),
                startTime: start,
                endTime: end,
                attendees: selectedAttendees.length > 0 ? selectedAttendees : [currentMember.id],
                agenda: String(fd.get('agenda') || '').trim(),
                taskId: meetingModalState.taskId || null
              });
            }}
            className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">Schedule Workspace Meeting</h3>
              <button
                type="button"
                onClick={() => setMeetingModalState(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-slate-500 mb-1">Meeting title</label>
                <input
                  name="title"
                  required
                  defaultValue={meetingModalState.title || ''}
                  placeholder="e.g., Q4 Launch Readiness Sync"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Date</label>
                  <input
                    name="date"
                    type="date"
                    defaultValue={meetingModalState.date || getLocalISODate(0)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Start time</label>
                  <input
                    name="startTime"
                    type="time"
                    defaultValue={meetingModalState.startTime || '10:00'}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Participants</label>
                <div className="flex flex-wrap gap-2">
                  {members.map((m) => {
                    const checked = (meetingModalState.attendees || [currentMember.id]).includes(m.id);
                    return (
                      <label
                        key={m.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          name="attendees"
                          value={m.id}
                          defaultChecked={checked}
                          className="rounded border-slate-300 text-[#1D63ED]"
                        />
                        <span>{m.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Agenda</label>
                <textarea
                  name="agenda"
                  rows={2}
                  defaultValue={meetingModalState.agenda || ''}
                  placeholder="Key topics, decisions needed, and goals for this meeting..."
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMeetingModalState(null)}
                className="px-3 py-2 rounded-lg border border-slate-200 text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1D63ED] text-white font-medium hover:bg-[#1E40AF]"
              >
                Schedule
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
