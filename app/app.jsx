'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useCadenceApp } from './hooks/useCadenceApp';
import AppHeader from './components/AppHeader';
import AppDialogs from './components/AppDialogs';
import { TasksWorkspaceView } from './pages/TasksPage';
import { TeamAvailabilityView } from './pages/TeamPage';
import { TaskDetailPageView } from './pages/TaskDetailPage';
import { MessagesAndMeetingsView } from './pages/MessagesPage';
import { HomeDashboardView } from './pages/HomePage';
import { NotificationsView } from './pages/NotificationsPage';
import { SettingsView } from './pages/SettingsPage';
import CalendarWorkspaceView from './pages/CalendarPage';
import { Home, CheckCircle2, Calendar as CalendarIcon, Users, MessageSquare } from 'lucide-react';

// ============================================================================
// ADD TASK COMPOSER CARD (METADATA & DOCS AT TOP, FREEFORM INPUTS BELOW)
// ============================================================================
export default function App() {
  const pathname = usePathname();
  const {
    activeView,
    setActiveView,
    detailOriginView,
    setDetailOriginView,
    user,
    isGuest,
    guestMigrationError,
    userProfile,
    setUserProfile,
    workspaces,
    activeWorkspaceId,
    setActiveWorkspaceId,
    newWorkspaceName,
    setNewWorkspaceName,
    members,
    tasks,
    meetings,
    messages,
    channels,
    ensureTaskDiscussionChannel,
    notifications,
    setNotifications,
    statusTab,
    setStatusTab,
    projectFilter,
    setProjectFilter,
    searchQuery,
    setSearchQuery,
    groupByProject,
    setGroupByProject,
    setSelectedTaskId,
    setDismissedAlerts,
    undoStack,
    saveIndicator,
    calendarView,
    setCalendarView,
    anchorDate,
    setAnchorDate,
    calendarScope,
    setCalendarScope,
    showSmartAssistant,
    setShowSmartAssistant,
    recommendations,
    setRecommendations,
    inviteEmail,
    setInviteEmail,
    inviteName,
    setInviteName,
    inviteRole,
    setInviteRole,
    copiedInviteId,
    setCopiedInviteId,
    guestPortalMember,
    setGuestPortalMember,
    compareMemberIds,
    setCompareMemberIds,
    availabilityDate,
    setAvailabilityDate,
    activeChannelId,
    setActiveChannelId,
    handleCreateChannel,
    messageDraft,
    setMessageDraft,
    attachedTaskRefId,
    setAttachedTaskRefId,
    showTaskPickerInChat,
    setShowTaskPickerInChat,
    notifFilter,
    setNotifFilter,
    showJumpModal,
    setShowJumpModal,
    jumpQuery,
    setJumpQuery,
    meetingModalState,
    setMeetingModalState,
    quickComposerInputRef,
    searchInputRef,
    currentMember,
    allProjects,
    handleCreateTask,
    handleAddExampleTasks,
    handleUpdateTask,
    handleDeleteTask,
    handleUndo,
    runSmartSchedule,
    handleSupabaseAuth,
    handleSignOut,
    handleAddComment,
    handleSnoozeDeadlineOneHour,
    applyRecommendation,
    handleCreateWorkspace,
    handleInviteCollaborator,
    handleCreateMeeting,
    handleSendMessage,
    openTasks,
    todayTasksCount,
    waitingTasksCount,
    slippedTasksCount,
    doneTasksCount,
    unreadNotifCount,
    activeDeadlineAlerts,
    filteredTasks,
    selectedTask,
    openTaskDetailPage,
    supabase,
    getLocalISODate,
  } = useCadenceApp();

  const openTaskDiscussion = async (taskId) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    const channel = await ensureTaskDiscussionChannel(task);
    if (task.channelId !== channel.id) {
      await handleUpdateTask(task.id, { channelId: channel.id }, `Linked discussion to #${channel.name}`);
    }
    setActiveChannelId(channel.id);
    setAttachedTaskRefId(task.id);
    setActiveView('messages');
  };

  useEffect(() => {
    const taskDetailMatch = pathname.match(/^\/tasks\/([^/]+)\/?$/);
    if (taskDetailMatch) {
      let taskId = taskDetailMatch[1];
      try {
        taskId = decodeURIComponent(taskId);
      } catch {}
      setSelectedTaskId(taskId);
      setDetailOriginView('tasks');
      setActiveView('taskDetail', taskId);
      return;
    }

    const pathViews = {
      '/': 'home',
      '/tasks': 'tasks',
      '/calendar': 'calendar',
      '/collaborators': 'team',
      '/messages': 'messages',
      '/notifications': 'notifications',
      '/settings': 'settings'
    };
    setActiveView(pathViews[pathname] || 'home');
  }, [pathname, setActiveView, setDetailOriginView, setSelectedTaskId]);

  const supabaseConnected = Boolean(supabase);

  const primaryNavItems = [
    { id: 'home', label: 'Overview', Icon: Home },
    { id: 'tasks', label: 'Tasks', Icon: CheckCircle2 },
    { id: 'calendar', label: 'Calendar', Icon: CalendarIcon },
    { id: 'team', label: 'Collaborators', Icon: Users },
    { id: 'messages', label: 'Messages', Icon: MessageSquare }
  ];

  return (
    <div
      style={{
        fontFamily:
          "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      }}
      className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col antialiased tracking-[-0.01em]"
    >
      <AppHeader
        activeView={activeView}
        setActiveView={setActiveView}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        setActiveWorkspaceId={setActiveWorkspaceId}
        primaryNavItems={primaryNavItems}
        saveIndicator={saveIndicator}
        handleUndo={handleUndo}
        undoStack={undoStack}
        setShowJumpModal={setShowJumpModal}
        unreadNotifCount={unreadNotifCount}
        userProfile={userProfile}
        isGuest={isGuest}
      />
      <main className="flex-1 flex flex-col min-w-0 min-h-0">
        <div className={selectedTask && activeView !== 'taskDetail'
          ? 'grid grid-cols-1 lg:grid-cols-2 flex-1 min-h-0 min-w-0'
          : 'flex-1 min-w-0'}>
        <section className={selectedTask && activeView !== 'taskDetail'
          ? 'order-last min-w-0 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto border-b lg:border-b-0 lg:border-l border-slate-200'
          : 'min-w-0'}>
        {activeView === 'tasks' && (
          <TasksWorkspaceView
            activeDeadlineAlerts={activeDeadlineAlerts}
            setSelectedTaskId={setSelectedTaskId}
            handleSnoozeDeadlineOneHour={handleSnoozeDeadlineOneHour}
            setDismissedAlerts={setDismissedAlerts}
            quickComposerInputRef={quickComposerInputRef}
            members={members}
            currentMember={currentMember}
            allProjects={allProjects}
            handleCreateTask={handleCreateTask}
            handleAddExampleTasks={handleAddExampleTasks}
            taskCount={tasks.length}
            statusTab={statusTab}
            setStatusTab={setStatusTab}
            openTasks={openTasks}
            todayTasksCount={todayTasksCount}
            waitingTasksCount={waitingTasksCount}
            slippedTasksCount={slippedTasksCount}
            doneTasksCount={doneTasksCount}
            projectFilter={projectFilter}
            setProjectFilter={setProjectFilter}
            groupByProject={groupByProject}
            setGroupByProject={setGroupByProject}
            searchInputRef={searchInputRef}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            filteredTasks={filteredTasks}
            handleUpdateTask={handleUpdateTask}
            openTaskDetailPage={openTaskDetailPage}
          />
        )}
        {activeView === 'home' && (
          <HomeDashboardView
            tasks={tasks}
            meetings={meetings}
            currentMember={currentMember}
            onOpenTaskDetail={(id) => openTaskDetailPage(id, 'home')}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'taskDetail' && selectedTask && (
          <TaskDetailPageView
            task={selectedTask}
            members={members}
            channels={channels}
            meetings={meetings}
            allProjects={allProjects}
            currentUserName={currentMember.name}
            originView={detailOriginView}
            onBackToOrigin={() => {
              setSelectedTaskId(null);
              setActiveView(detailOriginView || 'home');
            }}
            onNavigateToTasks={(proj) => {
              setProjectFilter(proj || 'all');
              setActiveView('tasks');
            }}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onAddComment={(txt) => handleAddComment(selectedTask.id, txt)}
            onOpenChannel={openTaskDiscussion}
            onScheduleMeetingForTask={() =>
              setMeetingModalState({
                date: selectedTask.deadline || getLocalISODate(0),
                startTime: '11:00',
                taskId: selectedTask.id,
                attendees: selectedTask.assignees?.length ? selectedTask.assignees : [currentMember.id],
                title: `Sync: ${selectedTask.title}`,
                agenda: `Review progress and next steps for "${selectedTask.title}".`
              })
            }
          />
        )}

        {activeView === 'calendar' && (
          <CalendarWorkspaceView
            tasks={tasks}
            meetings={meetings}
            members={members}
            currentMember={currentMember}
            calendarView={calendarView}
            setCalendarView={setCalendarView}
            anchorDate={anchorDate}
            setAnchorDate={setAnchorDate}
            filterScope={calendarScope}
            setFilterScope={setCalendarScope}
            onUpdateTask={handleUpdateTask}
            onOpenTask={(id) => setSelectedTaskId(id)}
            onOpenNewMeeting={(date, startTime) =>
              setMeetingModalState({ date: date || getLocalISODate(0), startTime: startTime || '10:00' })
            }
            onRunSmartSchedule={runSmartSchedule}
            showSmartAssistant={showSmartAssistant}
            setShowSmartAssistant={setShowSmartAssistant}
            recommendations={recommendations}
            setRecommendations={setRecommendations}
            onApplyRecommendation={applyRecommendation}
          />
        )}

        {activeView === 'team' && (
          <TeamAvailabilityView
            workspaces={workspaces}
            activeWorkspace={workspaces.find((w) => w.id === activeWorkspaceId)}
            onSelectWorkspace={setActiveWorkspaceId}
            newWorkspaceName={newWorkspaceName}
            setNewWorkspaceName={setNewWorkspaceName}
            onCreateWorkspace={handleCreateWorkspace}
            members={members}
            currentMember={currentMember}
            tasks={tasks}
            meetings={meetings}
            inviteEmail={inviteEmail}
            setInviteEmail={setInviteEmail}
            inviteName={inviteName}
            setInviteName={setInviteName}
            inviteRole={inviteRole}
            setInviteRole={setInviteRole}
            onInviteCollaborator={handleInviteCollaborator}
            copiedInviteId={copiedInviteId}
            setCopiedInviteId={setCopiedInviteId}
            onOpenGuestPortal={(member) => setGuestPortalMember(member)}
            compareMemberIds={compareMemberIds}
            setCompareMemberIds={setCompareMemberIds}
            availabilityDate={availabilityDate}
            setAvailabilityDate={setAvailabilityDate}
            onScheduleAtSlot={(date, startTime, attendees) =>
              setMeetingModalState({ date, startTime, attendees })
            }
            onOpenTask={(id) => setSelectedTaskId(id)}
          />
        )}

        {activeView === 'messages' && (
          <MessagesAndMeetingsView
            workspaceName={workspaces.find((workspace) => workspace.id === activeWorkspaceId)?.name || 'Workspace'}
            members={members}
            currentMember={currentMember}
            tasks={tasks}
            meetings={meetings}
            messages={messages}
            channels={channels}
            activeChannelId={activeChannelId}
            setActiveChannelId={setActiveChannelId}
            onCreateChannel={handleCreateChannel}
            messageDraft={messageDraft}
            setMessageDraft={setMessageDraft}
            attachedTaskRefId={attachedTaskRefId}
            setAttachedTaskRefId={setAttachedTaskRefId}
            showTaskPickerInChat={showTaskPickerInChat}
            setShowTaskPickerInChat={setShowTaskPickerInChat}
            onSendMessage={handleSendMessage}
            onOpenTask={(id) => setSelectedTaskId(id)}
            onOpenNewMeeting={() =>
              setMeetingModalState({ date: getLocalISODate(0), startTime: '15:00' })
            }
          />
        )}

        {activeView === 'notifications' && (
          <NotificationsView
            notifications={notifications}
            tasks={tasks}
            filter={notifFilter}
            setFilter={setNotifFilter}
            onMarkRead={(id) =>
              setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
            }
            onMarkAllRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
            onOpenTask={(id) => {
              setActiveView('tasks');
              setSelectedTaskId(id);
            }}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            user={user}
            isGuest={isGuest}
            guestMigrationError={guestMigrationError}
            userProfile={userProfile}
            supabaseConnected={supabaseConnected}
            onAuth={handleSupabaseAuth}
            onSignOut={handleSignOut}
            onSaveProfile={async (next) => {
              setUserProfile(next);
              if (supabase) {
                try {
                  await supabase.auth.updateUser({
                    data: { display_name: next.displayName }
                  });
                } catch (e) {}
              }
            }}
          />
        )}
        </section>

        {selectedTask && activeView !== 'taskDetail' && (
          <section className="order-first min-w-0 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
            <TaskDetailPageView
              task={selectedTask}
              isSplitPane
              members={members}
              channels={channels}
              meetings={meetings}
              allProjects={allProjects}
              currentUserName={currentMember.name}
              originView={detailOriginView}
              onBackToOrigin={() => {
                setSelectedTaskId(null);
                setActiveView(detailOriginView || 'home');
              }}
              onCloseTaskPane={() => setSelectedTaskId(null)}
              onNavigateToTasks={(proj) => {
                setProjectFilter(proj || 'all');
                setActiveView('tasks');
              }}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
              onAddComment={(txt) => handleAddComment(selectedTask.id, txt)}
              onOpenChannel={openTaskDiscussion}
              onScheduleMeetingForTask={() =>
                setMeetingModalState({
                  date: selectedTask.deadline || getLocalISODate(0),
                  startTime: '11:00',
                  taskId: selectedTask.id,
                  attendees: selectedTask.assignees?.length ? selectedTask.assignees : [currentMember.id],
                  title: `Sync: ${selectedTask.title}`,
                  agenda: `Review progress and next steps for "${selectedTask.title}".`
                })
              }
            />
          </section>
        )}
        </div>
      </main>

      <AppDialogs
        activeView={activeView}
        currentMember={currentMember}
        handleUpdateTask={handleUpdateTask}
        setMeetingModalState={setMeetingModalState}
        guestPortalMember={guestPortalMember}
        tasks={tasks}
        setGuestPortalMember={setGuestPortalMember}
        showJumpModal={showJumpModal}
        setShowJumpModal={setShowJumpModal}
        jumpQuery={jumpQuery}
        setJumpQuery={setJumpQuery}
        primaryNavItems={primaryNavItems}
        openTaskDetailPage={openTaskDetailPage}
        setActiveView={setActiveView}
        meetingModalState={meetingModalState}
        handleCreateMeeting={handleCreateMeeting}
        members={members}
        getLocalISODate={getLocalISODate}
      />
    </div>
  );
}
