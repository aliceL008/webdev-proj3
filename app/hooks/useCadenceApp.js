'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';

// ============================================================================
// CONSTANTS, SUPABASE CLIENT & DATE UTILITIES
// ============================================================================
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

const appId = typeof window !== 'undefined' && window.__app_id ? window.__app_id : 'cadence-default';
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

export function useCadenceApp() {
  const [activeView, setActiveView] = useState('home');
  const [detailOriginView, setDetailOriginView] = useState('home');
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState({ displayName: 'My Account' });

  const [workspaces, setWorkspaces] = useState([{ id: 'ws-main', name: 'My Workspace' }]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState('ws-main');
  const [newWorkspaceName, setNewWorkspaceName] = useState('');

  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [statusTab, setStatusTab] = useState('open');
  const [projectFilter, setProjectFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupByProject, setGroupByProject] = useState(false);

  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [dismissedAlerts, setDismissedAlerts] = useState([]);
  const [undoStack, setUndoStack] = useState([]);
  const [saveIndicator, setSaveIndicator] = useState('Saved');

  const [calendarView, setCalendarView] = useState('week');
  const [anchorDate, setAnchorDate] = useState(getLocalISODate(0));
  const [calendarScope, setCalendarScope] = useState('all');
  const [showSmartAssistant, setShowSmartAssistant] = useState(false);
  const [recommendations, setRecommendations] = useState([]);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState('');
  const [copiedInviteId, setCopiedInviteId] = useState(null);
  const [guestPortalMember, setGuestPortalMember] = useState(null);
  const [compareMemberIds, setCompareMemberIds] = useState(['m-alice']);
  const [availabilityDate, setAvailabilityDate] = useState(getLocalISODate(0));

  const [activeChannelId, setActiveChannelId] = useState('general');
  const [messageDraft, setMessageDraft] = useState('');
  const [attachedTaskRefId, setAttachedTaskRefId] = useState('');
  const [showTaskPickerInChat, setShowTaskPickerInChat] = useState(false);
  const [notifFilter, setNotifFilter] = useState('all');

  const [showJumpModal, setShowJumpModal] = useState(false);
  const [jumpQuery, setJumpQuery] = useState('');
  const [meetingModalState, setMeetingModalState] = useState(null);

  const quickComposerInputRef = useRef(null);
  const searchInputRef = useRef(null);
  const lastAuthUserIdRef = useRef(null);

  const upsertSupabaseRecord = useCallback(
    async (collectionName, recordId, payload, workspaceId = activeWorkspaceId) => {
      if (!supabase || !user) return;
      try {
        const { error } = await supabase.from('cadence_records').upsert(
          {
            id: `${appId}:${user.id}:${workspaceId}:${collectionName}:${recordId}`,
            owner_id: user.id,
            app_id: appId,
            workspace_id: workspaceId,
            collection: collectionName,
            record_id: recordId,
            data: payload,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'id' }
        );
        if (error) {
          console.warn(`Supabase upsert (${collectionName}) error:`, error.message);
        }
      } catch (err) {
        console.warn(`Supabase upsert (${collectionName}) exception:`, err);
      }
    },
    [user, activeWorkspaceId]
  );

  const deleteSupabaseRecord = useCallback(
    async (collectionName, recordId, workspaceId = activeWorkspaceId) => {
      if (!supabase || !user) return;
      try {
        const { error } = await supabase
          .from('cadence_records')
          .delete()
          .eq('id', `${appId}:${user.id}:${workspaceId}:${collectionName}:${recordId}`)
          .eq('workspace_id', workspaceId)
          .eq('owner_id', user.id);
        if (error) {
          console.warn(`Supabase delete (${collectionName}) error:`, error.message);
        }
      } catch (err) {
        console.warn(`Supabase delete (${collectionName}) exception:`, err);
      }
    },
    [user, activeWorkspaceId]
  );

  const seedInitialData = useCallback(async (uid) => {
    const starterMembers = [
      {
        id: 'm-alice',
        uid,
        name: 'Jordan Patel',
        email: 'jordan@cadence.app',
        role: 'Product Lead',
        workStart: '09:00',
        workEnd: '17:30',
        shareDetails: true,
        status: 'active'
      },
      {
        id: 'm-marcus',
        name: 'Marcus Chen (Acme)',
        email: 'marcus@acme.io',
        role: 'Security Partner',
        workStart: '09:30',
        workEnd: '18:00',
        shareDetails: true,
        status: 'invited',
        inviteToken: 'guest-marcus'
      },
      {
        id: 'm-priya',
        name: 'Priya Nair',
        email: 'priya@cadence.app',
        role: 'Staff Designer',
        workStart: '09:00',
        workEnd: '17:00',
        shareDetails: true,
        status: 'active'
      }
    ];

    const today = getLocalISODate(0);
    const tomorrow = getLocalISODate(1);
    const inThreeDays = getLocalISODate(3);

    const starterTasks = [
      {
        id: 't-1',
        title: 'Finalize vendor security questionnaire',
        description:
          'Waiting on Marcus to sign section 4. Share link is active so he can review without creating an account.',
        notes: 'Waiting on Marcus to sign section 4.',
        project: 'Operations',
        assignees: ['m-marcus'],
        priority: 'Urgent',
        status: 'Waiting on',
        startDate: today,
        deadline: today,
        deadlineTime: '16:00',
        durationMinutes: 45,
        estimatedHours: 1,
        recurrence: 'One-time',
        progress: 75,
        links: [{ label: 'Security Portal', url: 'https://example.com/security' }],
        attachments: [{ name: 'SOC2-Checklist.pdf', size: '420 KB' }],
        comments: [],
        history: [{ id: 'h-1', actor: 'Jordan Patel', action: 'Created task', timestamp: Date.now() - 7200000 }]
      },
      {
        id: 't-2',
        title: 'Send weekly stakeholder status digest',
        description: 'Highlight Q4 launch milestones and open design sign-offs.',
        notes: 'Highlight Q4 launch milestones and open design sign-offs.',
        project: 'Product Core',
        assignees: ['m-alice'],
        priority: 'High',
        status: 'To do',
        startDate: today,
        deadline: today,
        deadlineTime: '17:00',
        durationMinutes: 30,
        estimatedHours: 0.5,
        recurrence: 'Weekly',
        progress: 20,
        links: [],
        attachments: [],
        comments: [],
        history: [{ id: 'h-2', actor: 'Jordan Patel', action: 'Created recurring task', timestamp: Date.now() - 3600000 }]
      },
      {
        id: 't-3',
        title: 'Prepare sprint review deck & demo script',
        description: "Slides 1–4 drafted. Still need metrics screenshot from Tuesday's run.",
        notes: "Slides 1–4 drafted. Still need metrics screenshot from Tuesday's run.",
        project: 'Product Core',
        assignees: ['m-alice'],
        priority: 'High',
        status: 'In progress',
        startDate: today,
        deadline: tomorrow,
        deadlineTime: '11:00',
        durationMinutes: 60,
        estimatedHours: 1,
        recurrence: 'One-time',
        progress: 50,
        links: [],
        attachments: [],
        comments: [],
        history: [{ id: 'h-3', actor: 'Jordan Patel', action: 'Updated progress to 50%', timestamp: Date.now() - 1800000 }]
      },
      {
        id: 't-4',
        title: 'Review monthly cloud & SaaS spend report',
        description: 'Compare seat count against active team members.',
        notes: 'Compare seat count against active team members.',
        project: 'Operations',
        assignees: ['m-alice'],
        priority: 'Medium',
        status: 'To do',
        startDate: today,
        deadline: inThreeDays,
        deadlineTime: '14:00',
        durationMinutes: 45,
        estimatedHours: 1,
        recurrence: 'Monthly',
        progress: 0,
        links: [],
        attachments: [],
        comments: [],
        history: [{ id: 'h-4', actor: 'Jordan Patel', action: 'Created task', timestamp: Date.now() - 900000 }]
      }
    ];

    const starterMeetings = [
      {
        id: 'mtg-1',
        title: 'Security Sign-off Sync',
        date: today,
        startTime: '14:00',
        endTime: '14:30',
        attendees: ['m-alice', 'm-marcus'],
        taskId: 't-1'
      }
    ];

    const starterMessages = [
      {
        id: 'msg-1',
        channelId: 'general',
        senderId: 'm-priya',
        senderName: 'Priya Nair',
        text: 'Design tokens for the Q4 launch are ready for review.',
        taskRefId: 't-3',
        createdAt: Date.now() - 5400000
      }
    ];

    const starterNotifs = [
      {
        id: 'n-1',
        type: 'deadline',
        title: 'Upcoming deadline today',
        body: 'Finalize vendor security questionnaire is due at 4:00 PM.',
        taskId: 't-1',
        read: false,
        createdAt: Date.now() - 1200000
      }
    ];

    setMembers(starterMembers);
    setTasks(starterTasks);
    setMeetings(starterMeetings);
    setMessages(starterMessages);
    setNotifications(starterNotifs);

    if (supabase && uid) {
      try {
        const rows = [
          {
            id: `${appId}:${uid}:ws-main:workspaces:ws-main`,
            app_id: appId,
            workspace_id: 'ws-main',
            collection: 'workspaces',
            record_id: 'ws-main',
            data: { id: 'ws-main', name: 'My Workspace' },
            updated_at: new Date().toISOString()
          },
          ...starterMembers.map((m) => ({
            id: `${appId}:${uid}:ws-main:members:${m.id}`,
            app_id: appId,
            workspace_id: 'ws-main',
            collection: 'members',
            record_id: m.id,
            data: m,
            updated_at: new Date().toISOString()
          })),
          ...starterTasks.map((t) => ({
            id: `${appId}:${uid}:ws-main:tasks:${t.id}`,
            app_id: appId,
            workspace_id: 'ws-main',
            collection: 'tasks',
            record_id: t.id,
            data: t,
            updated_at: new Date().toISOString()
          })),
          ...starterMeetings.map((mtg) => ({
            id: `${appId}:${uid}:ws-main:meetings:${mtg.id}`,
            app_id: appId,
            workspace_id: 'ws-main',
            collection: 'meetings',
            record_id: mtg.id,
            data: mtg,
            updated_at: new Date().toISOString()
          })),
          ...starterMessages.map((msg) => ({
            id: `${appId}:${uid}:ws-main:messages:${msg.id}`,
            app_id: appId,
            workspace_id: 'ws-main',
            collection: 'messages',
            record_id: msg.id,
            data: msg,
            updated_at: new Date().toISOString()
          })),
          ...starterNotifs.map((n) => ({
            id: `${appId}:${uid}:ws-main:notifications:${n.id}`,
            app_id: appId,
            workspace_id: 'ws-main',
            collection: 'notifications',
            record_id: n.id,
            data: n,
            updated_at: new Date().toISOString()
          }))
        ].map((row) => ({ ...row, owner_id: uid }));

        const { error } = await supabase
          .from('cadence_records')
          .upsert(rows, { onConflict: 'id' });
        if (error) {
          console.warn('Supabase initial seed error:', error.message);
        }
      } catch (err) {
        console.warn('Supabase initial seed fallback:', err);
      }
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setUser({ id: 'local-user', uid: 'local-user', displayName: 'My Account' });
      setAuthReady(true);
      seedInitialData('local-user');
      return;
    }

    let mounted = true;
    const applySession = (session) => {
      const authUser = session?.user;
      if (!authUser) {
        if (lastAuthUserIdRef.current !== null) {
          lastAuthUserIdRef.current = null;
          setActiveWorkspaceId('ws-main');
          setWorkspaces([{ id: 'ws-main', name: 'My Workspace' }]);
          setTasks([]);
          setMeetings([]);
          setMessages([]);
          setNotifications([]);
          setMembers([]);
        }
        setUser(null);
        return;
      }

      if (lastAuthUserIdRef.current !== authUser.id) {
        lastAuthUserIdRef.current = authUser.id;
        setActiveWorkspaceId('ws-main');
        setWorkspaces([{ id: 'ws-main', name: 'My Workspace' }]);
        setTasks([]);
        setMeetings([]);
        setMessages([]);
        setNotifications([]);
        setMembers([]);
      }

      const nextUser = {
        ...authUser,
        uid: authUser.id,
        displayName:
          authUser.user_metadata?.display_name ||
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.email?.split('@')[0] ||
          'Cadence Member'
      };
      setUser(nextUser);
      setUserProfile((previous) => ({ ...previous, displayName: nextUser.displayName }));
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      applySession(session);
      setAuthReady(true);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) console.warn('Supabase session lookup failed:', error.message);
      applySession(data?.session || null);
      setAuthReady(true);
    });

    return () => {
      mounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, [seedInitialData]);

  useEffect(() => {
    if (!authReady || !user || !supabase) return;

    let cancelled = false;

    const loadWorkspaceRecords = async () => {
      try {
        const { data, error } = await supabase
          .from('cadence_records')
          .select('collection, record_id, data')
          .eq('app_id', appId)
          .eq('workspace_id', activeWorkspaceId);

        if (error) {
          console.warn('Supabase fetch error:', error.message);
          return;
        }
        if (cancelled) return;

        if (!data || data.length === 0) {
          if (activeWorkspaceId === 'ws-main') {
            await seedInitialData(user.id || user.uid);
          } else {
            setMembers([]);
            setTasks([]);
            setMeetings([]);
            setMessages([]);
            setNotifications([]);
          }
          return;
        }

        const nextWorkspaces = [];
        const nextMembers = [];
        const nextTasks = [];
        const nextMeetings = [];
        const nextMessages = [];
        const nextNotifs = [];

        data.forEach((row) => {
          const item = { ...(row.data || {}), id: row.data?.id || row.record_id };
          if (row.collection === 'workspaces') nextWorkspaces.push(item);
          else if (row.collection === 'members') nextMembers.push(item);
          else if (row.collection === 'tasks') nextTasks.push(item);
          else if (row.collection === 'meetings') nextMeetings.push(item);
          else if (row.collection === 'messages') nextMessages.push(item);
          else if (row.collection === 'notifications') nextNotifs.push(item);
        });

        if (nextWorkspaces.length > 0) setWorkspaces(nextWorkspaces);
        if (nextMembers.length > 0) setMembers(nextMembers);
        setTasks(nextTasks);
        setMeetings(nextMeetings);
        nextMessages.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        setMessages(nextMessages);
        nextNotifs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setNotifications(nextNotifs);
      } catch (err) {
        console.warn('Supabase load error:', err);
      }
    };

    loadWorkspaceRecords();

    const channel = supabase
      .channel(`cadence-ws-${activeWorkspaceId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cadence_records',
          filter: `workspace_id=eq.${activeWorkspaceId}`
        },
        () => {
          loadWorkspaceRecords();
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [authReady, user, activeWorkspaceId, seedInitialData]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowJumpModal((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setSelectedTaskId(null);
        setShowJumpModal(false);
        setMeetingModalState(null);
        setGuestPortalMember(null);
        return;
      }
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setActiveView('tasks');
        setTimeout(() => quickComposerInputRef.current?.focus(), 40);
      } else if (e.key === '/') {
        e.preventDefault();
        setActiveView('tasks');
        setTimeout(() => searchInputRef.current?.focus(), 40);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentMember = useMemo(() => {
    const member =
      members.find((m) => user?.id && m.uid === user.id) ||
      members.find((m) => m.id === 'm-alice') ||
      members[0] ||
      { id: 'm-alice' };

    return {
      ...member,
      name: userProfile.displayName || user?.displayName || member.name || 'Cadence Member',
      email: user?.email || member.email || ''
    };
  }, [members, user, userProfile.displayName]);

  const allProjects = useMemo(() => {
    const set = new Set(DEFAULT_PROJECTS);
    tasks.forEach((t) => {
      if (t.project) set.add(t.project);
    });
    return Array.from(set);
  }, [tasks]);

  const markSaved = () => {
    setSaveIndicator('Saving...');
    setTimeout(() => setSaveIndicator('Saved'), 500);
  };

  const handleCreateTask = async (payload, openAfter = false) => {
    const id = `t-${Date.now()}`;
    const initialDesc = payload.description || payload.notes || '';
    const newTask = {
      id,
      title: payload.title,
      description: initialDesc,
      initialDescription: initialDesc,
      notes: payload.notes || initialDesc.split('\n')[0] || '',
      project: payload.project || 'Product Core',
      assignees: payload.assignees || [currentMember.id],
      priority: payload.priority || 'Medium',
      status: payload.status || 'To do',
      startDate: payload.startDate || getLocalISODate(0),
      deadline: payload.deadline || getLocalISODate(0),
      deadlineTime: payload.deadlineTime || '17:00',
      durationMinutes: payload.durationMinutes || 45,
      estimatedHours: payload.estimatedHours || 1,
      recurrence: payload.recurrence || 'One-time',
      progress: payload.progress || 0,
      links: payload.links || [],
      attachments: payload.attachments || [],
      comments: [],
      history: [{ id: `h-${Date.now()}`, actor: currentMember.name, action: 'Created task', timestamp: Date.now() }]
    };

    setTasks((prev) => [newTask, ...prev]);
    setUndoStack((prev) => [...prev, { type: 'create_task', task: newTask }]);
    markSaved();
    await upsertSupabaseRecord('tasks', id, newTask);

    if (openAfter) {
      setSelectedTaskId(id);
    }
  };

  const handleUpdateTask = async (taskId, patch, historyNote = null) => {
    const existing = tasks.find((t) => t.id === taskId);
    if (!existing) return;

    const prevSnapshot = { ...existing };
    const nextHistory = historyNote
      ? [
          ...(existing.history || []),
          {
            id: `h-${Date.now()}`,
            actor: currentMember.name,
            action: historyNote,
            detail: historyNote,
            timestamp: Date.now()
          }
        ]
      : existing.history || [];

    const updatedTask = {
      ...existing,
      ...patch,
      history: nextHistory
    };

    setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)));
    setUndoStack((prev) => [...prev, { type: 'update_task', prevTask: prevSnapshot }]);
    markSaved();
    await upsertSupabaseRecord('tasks', taskId, updatedTask);
  };

  const handleDeleteTask = async (taskOrId) => {
    const targetId = typeof taskOrId === 'string' ? taskOrId : taskOrId?.id;
    const existing = tasks.find((t) => t.id === targetId);
    if (!existing) return;

    setTasks((prev) => prev.filter((t) => t.id !== targetId));
    setUndoStack((prev) => [...prev, { type: 'delete_task', task: existing }]);
    if (selectedTaskId === targetId) {
      setSelectedTaskId(null);
      if (activeView === 'taskDetail') {
        setActiveView(detailOriginView || 'home');
      }
    }
    markSaved();
    await deleteSupabaseRecord('tasks', targetId);
  };

  const handleUndo = async () => {
    const lastEntry = undoStack[undoStack.length - 1];
    if (!lastEntry) return;

    setUndoStack((prev) => prev.slice(0, -1));

    if (lastEntry.type === 'create_task' && lastEntry.task) {
      setTasks((prev) => prev.filter((t) => t.id !== lastEntry.task.id));
      markSaved();
      await deleteSupabaseRecord('tasks', lastEntry.task.id);
    } else if (lastEntry.type === 'update_task' && lastEntry.prevTask) {
      setTasks((prev) =>
        prev.map((t) => (t.id === lastEntry.prevTask.id ? lastEntry.prevTask : t))
      );
      markSaved();
      await upsertSupabaseRecord('tasks', lastEntry.prevTask.id, lastEntry.prevTask);
    } else if (lastEntry.type === 'delete_task' && lastEntry.task) {
      setTasks((prev) => [lastEntry.task, ...prev]);
      markSaved();
      await upsertSupabaseRecord('tasks', lastEntry.task.id, lastEntry.task);
    }
  };

  const runSmartSchedule = async () => {
    setShowSmartAssistant(true);
    try {
      const res = await fetch('/api/ai/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks,
          meetings,
          anchorDate
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.recommendations)) {
          setRecommendations(data.recommendations);
          return;
        }
      }
    } catch (err) {
      console.warn('Falling back to local smart scheduler:', err);
    }

    const unscheduled = tasks.filter((t) => t.status !== 'Done' && !t.scheduledDate);
    const slots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];
    const proposals = unscheduled.map((t, idx) => {
      const overdue = isOverdue(t);
      const suggestedDate = overdue ? getLocalISODate(1) : t.deadline || getLocalISODate(0);
      const suggestedTime = slots[idx % slots.length];
      return {
        id: `rec-${t.id}`,
        taskId: t.id,
        taskTitle: t.title,
        wasOverdue: overdue,
        suggestedDate,
        suggestedTime,
        suggestedDeadline: overdue ? suggestedDate : t.deadline,
        reason: overdue
          ? 'Overdue task — rescheduled into open morning focus block.'
          : `${t.priority} priority · fits open slot ahead of ${formatDisplayDate(t.deadline)} deadline.`
      };
    });
    setRecommendations(proposals);
  };

  const handleSupabaseAuth = async ({ mode, email, password, displayName }) => {
    if (!supabase) {
      throw new Error('Add your Supabase URL and public key to .env.local to enable accounts.');
    }

    if (mode === 'google') {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin }
      });
      if (error) throw error;
      return { redirecting: true };
    }

    if (mode === 'signUp') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName } }
      });
      if (error) throw error;
      if (!data.session) return { needsEmailConfirmation: true };
      return { user: data.user };
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return { user: data.user };
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  };

  const handleAddComment = async (taskId, text) => {
    const existing = tasks.find((t) => t.id === taskId);
    if (!existing) return;
    const newComment = {
      id: `c-${Date.now()}`,
      authorName: currentMember.name,
      text,
      createdAt: Date.now()
    };
    const nextComments = [...(existing.comments || []), newComment];
    await handleUpdateTask(taskId, { comments: nextComments }, 'Added a comment');
  };

  const handleSnoozeDeadlineOneHour = async (task) => {
    const [hStr, mStr] = (task.deadlineTime || '17:00').split(':');
    const nextHour = Math.min(23, Number(hStr) + 1);
    const nextTime = `${String(nextHour).padStart(2, '0')}:${mStr || '00'}`;
    await handleUpdateTask(
      task.id,
      { deadlineTime: nextTime },
      `Snoozed deadline +1h to ${formatTime12h(nextTime)}`
    );
  };

  const applyRecommendation = async (rec) => {
    await handleUpdateTask(
      rec.taskId,
      {
        scheduledDate: rec.suggestedDate,
        scheduledTime: rec.suggestedTime,
        deadline: rec.suggestedDeadline
      },
      `Smart-scheduled for ${formatDisplayDate(rec.suggestedDate)} at ${rec.suggestedTime}`
    );
    setRecommendations((prev) => prev.filter((r) => r.id !== rec.id));
  };

  const handleCreateWorkspace = async () => {
    if (!newWorkspaceName.trim()) return;
    const id = `ws-${Date.now()}`;
    const ws = { id, name: newWorkspaceName.trim() };
    setWorkspaces((prev) => [...prev, ws]);
    setActiveWorkspaceId(id);
    setNewWorkspaceName('');
    await upsertSupabaseRecord('workspaces', id, ws, 'ws-main');
  };

  const handleInviteCollaborator = async () => {
    if (!inviteEmail.trim()) return;
    const id = `m-${Date.now()}`;
    const newMember = {
      id,
      name: inviteName.trim() || inviteEmail.split('@')[0],
      email: inviteEmail.trim(),
      role: inviteRole.trim() || 'Collaborator',
      workStart: '09:00',
      workEnd: '17:30',
      shareDetails: true,
      status: 'invited',
      inviteToken: `guest-${Date.now()}`
    };
    setMembers((prev) => [...prev, newMember]);
    setInviteName('');
    setInviteEmail('');
    setInviteRole('');
    await upsertSupabaseRecord('members', id, newMember);
  };

  const handleCreateMeeting = async (mtgPayload) => {
    const id = `mtg-${Date.now()}`;
    const newMtg = { id, ...mtgPayload };
    setMeetings((prev) => [...prev, newMtg]);
    setMeetingModalState(null);
    await upsertSupabaseRecord('meetings', id, newMtg);
  };

  const handleSendMessage = async () => {
    if (!messageDraft.trim() && !attachedTaskRefId) return;
    const id = `msg-${Date.now()}`;
    const msg = {
      id,
      channelId: activeChannelId,
      senderId: currentMember.id,
      senderName: currentMember.name,
      text: messageDraft.trim(),
      taskRefId: attachedTaskRefId || null,
      createdAt: Date.now()
    };
    setMessages((prev) => [...prev, msg]);
    setMessageDraft('');
    setAttachedTaskRefId('');
    await upsertSupabaseRecord('messages', id, msg);
  };

  const openTasks = useMemo(() => tasks.filter((t) => t.status !== 'Done'), [tasks]);
  const todayTasksCount = useMemo(() => openTasks.filter((t) => isDueToday(t)).length, [openTasks]);
  const waitingTasksCount = useMemo(
    () => openTasks.filter((t) => t.status === 'Waiting on').length,
    [openTasks]
  );
  const slippedTasksCount = useMemo(() => openTasks.filter((t) => isOverdue(t)).length, [openTasks]);
  const doneTasksCount = useMemo(() => tasks.filter((t) => t.status === 'Done').length, [tasks]);
  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const activeDeadlineAlerts = useMemo(
    () =>
      openTasks.filter(
        (t) =>
          (isDueToday(t) || isOverdue(t)) && !dismissedAlerts.includes(t.id)
      ),
    [openTasks, dismissedAlerts]
  );

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusTab === 'open' && t.status === 'Done') return false;
      if (statusTab === 'today' && !isDueToday(t)) return false;
      if (statusTab === 'waiting' && t.status !== 'Waiting on') return false;
      if (statusTab === 'slipped' && !isOverdue(t)) return false;
      if (statusTab === 'done' && t.status !== 'Done') return false;

      if (projectFilter !== 'all' && t.project !== projectFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${t.title} ${t.description || ''} ${t.notes || ''} ${t.project || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, statusTab, projectFilter, searchQuery]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) || null,
    [tasks, selectedTaskId]
  );

  const openTaskDetailPage = (taskId, origin = activeView) => {
    setDetailOriginView(origin === 'taskDetail' ? detailOriginView : origin);
    setSelectedTaskId(taskId);
    setActiveView('taskDetail');
  };

  return {
    activeView,
    setActiveView,
    detailOriginView,
    setDetailOriginView,
    user,
    setUser,
    authReady,
    setAuthReady,
    userProfile,
    setUserProfile,
    workspaces,
    setWorkspaces,
    activeWorkspaceId,
    setActiveWorkspaceId,
    newWorkspaceName,
    setNewWorkspaceName,
    members,
    setMembers,
    tasks,
    setTasks,
    meetings,
    setMeetings,
    messages,
    setMessages,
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
    selectedTaskId,
    setSelectedTaskId,
    dismissedAlerts,
    setDismissedAlerts,
    undoStack,
    setUndoStack,
    saveIndicator,
    setSaveIndicator,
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
    upsertSupabaseRecord,
    deleteSupabaseRecord,
    seedInitialData,
    currentMember,
    allProjects,
    markSaved,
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
    getLocalISODate
  };
}
