'use client';

import { useCadenceApp } from './hooks/useCadenceApp';
import AppHeader from './components/AppHeader';
import AppDialogs from './components/AppDialogs';
import AuthPage from './components/AuthPage';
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
  const {
    activeView,
    setActiveView,
    detailOriginView,
    authReady,
    user,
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

  const supabaseConnected = Boolean(supabase);
  if (supabaseConnected && !authReady) {
    return <AuthPage loading />;
  }
  if (supabaseConnected && !user) {
    return <AuthPage onAuth={handleSupabaseAuth} />;
  }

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
      />
      <main className="flex-1 flex flex-col min-w-0">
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
            meetings={meetings}
            allProjects={allProjects}
            currentUserName={currentMember.name}
            originView={detailOriginView}
            onBackToOrigin={() => setActiveView(detailOriginView || 'home')}
            onNavigateToTasks={(proj) => {
              setProjectFilter(proj || 'all');
              setActiveView('tasks');
            }}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onAddComment={(txt) => handleAddComment(selectedTask.id, txt)}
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
            onOpenNewMeeting={(date) =>
              setMeetingModalState({ date: date || getLocalISODate(0), startTime: '10:00' })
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
            members={members}
            currentMember={currentMember}
            tasks={tasks}
            meetings={meetings}
            messages={messages}
            activeChannelId={activeChannelId}
            setActiveChannelId={setActiveChannelId}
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
      </main>

      <AppDialogs
        selectedTask={selectedTask}
        activeView={activeView}
        meetings={meetings}
        currentMember={currentMember}
        setSelectedTaskId={setSelectedTaskId}
        handleUpdateTask={handleUpdateTask}
        handleDeleteTask={handleDeleteTask}
        handleAddComment={handleAddComment}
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
