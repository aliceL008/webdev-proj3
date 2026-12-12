'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';

// ============================================================================
// CONSTANTS, SUPABASE CLIENT & DATE UTILITIES
// ============================================================================
const STATUSES = ['To do', 'In progress', 'Waiting on', 'Done'];
const PRIORITIES = ['Urgent', 'High', 'Medium', 'Low'];
const RECURRENCE_OPTIONS = ['One-time', 'Daily', 'Weekly', 'Monthly'];
const LEGACY_PREVIEW_RECORDS = {
  members: ['m-marcus', 'm-priya'],
  tasks: ['t-1', 't-2', 't-3', 't-4'],
  meetings: ['mtg-1'],
  messages: ['msg-1'],
  notifications: ['n-1']
};
const GUEST_STORAGE_KEY = 'cadence-guest-workspaces-v1';
const GUEST_MIGRATION_KEY = 'cadence-guest-migration-v1';

function readGuestSnapshot(key = GUEST_STORAGE_KEY) {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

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
  const [activeView, setActiveViewState] = useState('home');
  const [detailOriginView, setDetailOriginView] = useState('home');
  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [guestDataReady, setGuestDataReady] = useState(false);
  const [guestMigrationPending, setGuestMigrationPending] = useState(false);
  const [guestMigrationError, setGuestMigrationError] = useState('');
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState({ displayName: 'My Account' });

  const [workspaces, setWorkspaces] = useState([{ id: 'ws-main', name: 'My Workspace' }]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState('ws-main');
  const [newWorkspaceName, setNewWorkspaceName] = useState('');

  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [messages, setMessages] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [channels, setChannels] = useState([{ id: 'general', name: 'general', isDefault: true }]);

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
  const guestMigrationInFlightRef = useRef(false);

  const buildGuestSnapshot = useCallback(() => {
    const saved = readGuestSnapshot() || {};
    return {
      ...saved,
      workspaces,
      activeWorkspaceId,
      userProfile,
      workspaceData: {
        ...(saved.workspaceData || {}),
        [activeWorkspaceId]: {
          members,
          tasks,
          meetings,
          messages,
          notifications,
          channels: channels.filter((channel) => !channel.isDefault)
        }
      }
    };
  }, [workspaces, activeWorkspaceId, userProfile, members, tasks, meetings, messages, notifications, channels]);

  const hydrateGuestWorkspace = useCallback((snapshot = readGuestSnapshot()) => {
    const guestUser = {
      id: 'guest-user',
      uid: 'guest-user',
      displayName: snapshot?.userProfile?.displayName || 'Guest'
    };
    const guestWorkspaces = snapshot?.workspaces?.length
      ? snapshot.workspaces
      : [{ id: 'ws-main', name: 'My Workspace' }];
    const workspaceId = guestWorkspaces.some((workspace) => workspace.id === snapshot?.activeWorkspaceId)
      ? snapshot.activeWorkspaceId
      : guestWorkspaces[0].id;
    const workspaceData = snapshot?.workspaceData?.[workspaceId] || {};
    const owner = {
      id: 'm-alice',
      uid: guestUser.id,
      name: guestUser.displayName,
      email: '',
      role: 'Owner',
      workStart: '09:00',
      workEnd: '17:30',
      shareDetails: true,
      status: 'active'
    };

    setUser(guestUser);
    setIsGuest(true);
    setUserProfile({ displayName: guestUser.displayName });
    setWorkspaces(guestWorkspaces);
    setActiveWorkspaceIdState(workspaceId);
    setMembers(workspaceData.members?.length ? workspaceData.members : [owner]);
    setTasks(workspaceData.tasks || []);
    setMeetings(workspaceData.meetings || []);
    setMessages(workspaceData.messages || []);
    setNotifications(workspaceData.notifications || []);
    setChannels([
      { id: 'general', name: 'general', isDefault: true },
      ...(workspaceData.channels || [])
    ]);
    setGuestDataReady(true);
    setAuthReady(true);
  }, []);

  const setActiveWorkspaceId = useCallback((workspaceId) => {
    if (!isGuest) {
      setActiveWorkspaceIdState(workspaceId);
      return;
    }

    const snapshot = buildGuestSnapshot();
    const workspaceData = snapshot.workspaceData[workspaceId] || {};
    const owner = {
      id: 'm-alice',
      uid: 'guest-user',
      name: userProfile.displayName || 'Guest',
      email: '',
      role: 'Owner',
      workStart: '09:00',
      workEnd: '17:30',
      shareDetails: true,
      status: 'active'
    };

    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          GUEST_STORAGE_KEY,
          JSON.stringify({ ...snapshot, activeWorkspaceId: workspaceId })
        );
      } catch (error) {
        console.warn('Could not save guest workspace:', error);
      }
    }

    setActiveWorkspaceIdState(workspaceId);
    setMembers(workspaceData.members?.length ? workspaceData.members : [owner]);
    setTasks(workspaceData.tasks || []);
    setMeetings(workspaceData.meetings || []);
    setMessages(workspaceData.messages || []);
    setNotifications(workspaceData.notifications || []);
    setChannels([
      { id: 'general', name: 'general', isDefault: true },
      ...(workspaceData.channels || [])
    ]);
  }, [isGuest, buildGuestSnapshot, userProfile.displayName]);

  useEffect(() => {
    if (!isGuest || !guestDataReady || guestMigrationPending || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(buildGuestSnapshot()));
    } catch (error) {
      console.warn('Could not save guest workspace:', error);
    }
  }, [isGuest, guestDataReady, guestMigrationPending, buildGuestSnapshot]);

  const setActiveView = useCallback((view, taskId) => {
    setActiveViewState(view);
    if (typeof window === 'undefined') return;

    const viewPaths = {
      home: '/',
      tasks: '/tasks',
      calendar: '/calendar',
      team: '/collaborators',
      messages: '/messages',
      notifications: '/notifications',
      settings: '/settings'
    };
    const nextPath = view === 'taskDetail' && taskId
      ? `/tasks/${encodeURIComponent(taskId)}`
      : viewPaths[view];

    if (nextPath && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }, []);

  const upsertSupabaseRecord = useCallback(
    async (collectionName, recordId, payload, workspaceId = activeWorkspaceId) => {
      if (!supabase || !user || isGuest) return;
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
    [user, activeWorkspaceId, isGuest]
  );

  const deleteSupabaseRecord = useCallback(
    async (collectionName, recordId, workspaceId = activeWorkspaceId) => {
      if (!supabase || !user || isGuest) return;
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
    [user, activeWorkspaceId, isGuest]
  );

  const seedInitialData = useCallback(async (uid, identity = {}) => {
    const owner = {
      id: 'm-alice',
      uid,
      name: identity.displayName || 'My Account',
      email: identity.email || '',
      role: 'Owner',
      workStart: '09:00',
      workEnd: '17:30',
      shareDetails: true,
      status: 'active'
    };

    const workspace = { id: 'ws-main', name: 'My Workspace' };
    setMembers([owner]);
    setTasks([]);
    setMeetings([]);
    setMessages([]);
    setNotifications([]);
    setChannels([{ id: 'general', name: 'general', isDefault: true }]);

    if (!supabase || !uid) return;

    try {
      const rows = [
        { collection: 'workspaces', recordId: workspace.id, data: workspace },
        { collection: 'members', recordId: owner.id, data: owner }
      ].map(({ collection, recordId, data }) => ({
        id: `${appId}:${uid}:ws-main:${collection}:${recordId}`,
        owner_id: uid,
        app_id: appId,
        workspace_id: 'ws-main',
        collection,
        record_id: recordId,
        data,
        updated_at: new Date().toISOString()
      }));

      const { error } = await supabase
        .from('cadence_records')
        .upsert(rows, { onConflict: 'id' });
      if (error) console.warn('Supabase workspace setup error:', error.message);
    } catch (err) {
      console.warn('Supabase workspace setup failed:', err);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      hydrateGuestWorkspace();
      return;
    }

    let mounted = true;
    const applySession = (session) => {
      const authUser = session?.user;
      if (!authUser) {
        if (lastAuthUserIdRef.current !== null) {
          lastAuthUserIdRef.current = null;
        }
        const guestSnapshot = readGuestSnapshot(GUEST_MIGRATION_KEY) || readGuestSnapshot();
        setGuestMigrationPending(false);
        hydrateGuestWorkspace(guestSnapshot);
        return;
      }

      const pendingGuestSnapshot = readGuestSnapshot(GUEST_MIGRATION_KEY);
      setGuestMigrationPending(Boolean(pendingGuestSnapshot));
      setIsGuest(Boolean(pendingGuestSnapshot));
      setGuestMigrationError('');

      if (lastAuthUserIdRef.current !== authUser.id) {
        lastAuthUserIdRef.current = authUser.id;
        if (!pendingGuestSnapshot) {
          setActiveWorkspaceIdState('ws-main');
          setWorkspaces([{ id: 'ws-main', name: 'My Workspace' }]);
          setTasks([]);
          setMeetings([]);
          setMessages([]);
          setNotifications([]);
          setChannels([{ id: 'general', name: 'general', isDefault: true }]);
          setMembers([]);
        }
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
      if (!pendingGuestSnapshot) {
        setUserProfile((previous) => ({ ...previous, displayName: nextUser.displayName }));
      }
      setAuthReady(true);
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
  }, [hydrateGuestWorkspace]);

  useEffect(() => {
    if (!authReady || !supabase || !user || !guestMigrationPending || guestMigrationInFlightRef.current) return;

    const guestSnapshot = readGuestSnapshot(GUEST_MIGRATION_KEY);
    if (!guestSnapshot) {
      setGuestMigrationPending(false);
      return;
    }
    guestMigrationInFlightRef.current = true;

    const migrateGuestWorkspace = async () => {
      try {
        const { data: existingRows, error: lookupError } = await supabase
          .from('cadence_records')
          .select('record_id, data')
          .eq('owner_id', user.id)
          .eq('app_id', appId)
          .eq('workspace_id', 'ws-main')
          .eq('collection', 'workspaces');
        if (lookupError) throw lookupError;

        const existingWorkspaces = (existingRows || []).map((row) => ({
          ...(row.data || {}),
          id: row.data?.id || row.record_id
        }));
        const guestWorkspaces = guestSnapshot.workspaces?.length
          ? guestSnapshot.workspaces
          : [{ id: 'ws-main', name: 'My Workspace' }];
        const mappedWorkspaces = guestWorkspaces.map((workspace, index) => ({
          id: `ws-guest-${user.id.slice(0, 8)}-${index + 1}`,
          name: existingWorkspaces.some((existing) => existing.name === workspace.name)
            ? `${workspace.name} (Guest)`
            : workspace.name
        }));
        const workspaceIdMap = new Map(
          guestWorkspaces.map((workspace, index) => [workspace.id, mappedWorkspaces[index].id])
        );
        const ownerMember = {
          id: 'm-alice',
          uid: user.id,
          name: userProfile.displayName || user.displayName || 'My Account',
          email: user.email || '',
          role: 'Owner',
          workStart: '09:00',
          workEnd: '17:30',
          shareDetails: true,
          status: 'active'
        };
        const rows = [];

        mappedWorkspaces.forEach((workspace, index) => {
          rows.push({
            id: `${appId}:${user.id}:ws-main:workspaces:${workspace.id}`,
            owner_id: user.id,
            app_id: appId,
            workspace_id: 'ws-main',
            collection: 'workspaces',
            record_id: workspace.id,
            data: workspace,
            updated_at: new Date().toISOString()
          });

          const sourceWorkspace = guestWorkspaces[index];
          const sourceData = guestSnapshot.workspaceData?.[sourceWorkspace.id] || {};
          const sourceMembers = sourceData.members?.length ? sourceData.members : [ownerMember];
          const records = {
            members: sourceMembers.map((member) => member.id === 'm-alice' ? ownerMember : member),
            tasks: sourceData.tasks || [],
            meetings: sourceData.meetings || [],
            messages: sourceData.messages || [],
            notifications: sourceData.notifications || [],
            channels: (sourceData.channels || []).filter((channel) => !channel.isDefault)
          };

          Object.entries(records).forEach(([collection, items]) => {
            items.forEach((item) => {
              rows.push({
                id: `${appId}:${user.id}:${workspace.id}:${collection}:${item.id}`,
                owner_id: user.id,
                app_id: appId,
                workspace_id: workspace.id,
                collection,
                record_id: item.id,
                data: item,
                updated_at: new Date().toISOString()
              });
            });
          });
        });

        if (rows.length) {
          const { error } = await supabase
            .from('cadence_records')
            .upsert(rows, { onConflict: 'id' });
          if (error) throw error;
        }

        const activeImportedWorkspace =
          workspaceIdMap.get(guestSnapshot.activeWorkspaceId) || mappedWorkspaces[0]?.id;
        window.localStorage.removeItem(GUEST_MIGRATION_KEY);
        setWorkspaces([...existingWorkspaces, ...mappedWorkspaces]);
        setActiveWorkspaceIdState(activeImportedWorkspace || 'ws-main');
        setGuestMigrationError('');
        setIsGuest(false);
        setGuestMigrationPending(false);
      } catch (error) {
        console.error('Guest workspace migration failed:', error);
        window.localStorage.removeItem(GUEST_MIGRATION_KEY);
        setGuestMigrationError('We could not save your guest workspace yet. Your guest work is still saved on this device; try signing in again to retry.');
        setGuestMigrationPending(false);
        setIsGuest(true);
        setUser({ id: 'guest-user', uid: 'guest-user', displayName: userProfile.displayName || 'Guest' });
        await supabase.auth.signOut({ scope: 'local' });
      } finally {
        guestMigrationInFlightRef.current = false;
      }
    };

    migrateGuestWorkspace();
  }, [authReady, supabase, user, isGuest, guestMigrationPending, userProfile.displayName]);

  useEffect(() => {
    if (!authReady || !user || !supabase || isGuest || guestMigrationPending) return;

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
            await seedInitialData(user.id || user.uid, {
              displayName: userProfile.displayName || user.displayName,
              email: user.email
            });
          } else {
            const owner = {
              id: 'm-alice',
              uid: user.id || user.uid,
              name: userProfile.displayName || user.displayName || 'My Account',
              email: user.email || '',
              role: 'Owner',
              workStart: '09:00',
              workEnd: '17:30',
              shareDetails: true,
              status: 'active'
            };
            setMembers([owner]);
            setTasks([]);
            setMeetings([]);
            setMessages([]);
            setNotifications([]);
            setChannels([{ id: 'general', name: 'general', isDefault: true }]);
            await upsertSupabaseRecord('members', owner.id, owner, activeWorkspaceId);
          }
          return;
        }

        const nextWorkspaces = [];
        const nextMembers = [];
        const nextTasks = [];
        const nextMeetings = [];
        const nextMessages = [];
        const nextNotifs = [];
        const nextChannels = [];

        data.forEach((row) => {
          const item = { ...(row.data || {}), id: row.data?.id || row.record_id };
          if (row.collection === 'workspaces') nextWorkspaces.push(item);
          else if (row.collection === 'members') nextMembers.push(item);
          else if (row.collection === 'tasks') nextTasks.push(item);
          else if (row.collection === 'meetings') nextMeetings.push(item);
          else if (row.collection === 'messages') nextMessages.push(item);
          else if (row.collection === 'notifications') nextNotifs.push(item);
          else if (row.collection === 'channels') nextChannels.push(item);
        });

        const legacyOwner = nextMembers.find((member) => member.uid === user.id) ||
          nextMembers.find((member) => member.id === 'm-alice');
        const owner = {
          ...(legacyOwner || {}),
          id: 'm-alice',
          uid: user.id || user.uid,
          name: userProfile.displayName || user.displayName || 'My Account',
          email: user.email || '',
          role: 'Owner',
          status: 'active'
        };
        const cleanedMembers = [
          owner,
          ...nextMembers.filter(
            (member) => member.id !== owner.id && !LEGACY_PREVIEW_RECORDS.members.includes(member.id)
          )
        ];
        const cleanedTasks = nextTasks.filter(
          (task) => !LEGACY_PREVIEW_RECORDS.tasks.includes(task.id)
        );
        const cleanedMeetings = nextMeetings.filter(
          (meeting) => !LEGACY_PREVIEW_RECORDS.meetings.includes(meeting.id)
        );
        const cleanedMessages = nextMessages.filter(
          (message) => !LEGACY_PREVIEW_RECORDS.messages.includes(message.id)
        );
        const cleanedNotifs = nextNotifs.filter(
          (notification) => !LEGACY_PREVIEW_RECORDS.notifications.includes(notification.id)
        );

        const legacyRowsToDelete = Object.entries(LEGACY_PREVIEW_RECORDS).flatMap(
          ([collection, recordIds]) =>
            recordIds
              .filter((recordId) => data.some((row) => row.collection === collection && row.record_id === recordId))
              .map((recordId) => deleteSupabaseRecord(collection, recordId, activeWorkspaceId))
        );
        if (legacyRowsToDelete.length) await Promise.all(legacyRowsToDelete);

        if (
          !legacyOwner ||
          legacyOwner.name !== owner.name ||
          legacyOwner.email !== owner.email ||
          legacyOwner.role !== owner.role ||
          legacyOwner.uid !== owner.uid
        ) {
          await upsertSupabaseRecord('members', owner.id, owner, activeWorkspaceId);
        }

        if (nextWorkspaces.length > 0) setWorkspaces(nextWorkspaces);
        setMembers(cleanedMembers);
        setTasks(cleanedTasks);
        setMeetings(cleanedMeetings);
        cleanedMessages.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        setMessages(cleanedMessages);
        cleanedNotifs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setNotifications(cleanedNotifs);
        setChannels([
          { id: 'general', name: 'general', isDefault: true },
          ...nextChannels.filter((channel) => channel.id !== 'general')
        ]);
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
  }, [authReady, user, isGuest, guestMigrationPending, userProfile.displayName, activeWorkspaceId, seedInitialData, deleteSupabaseRecord, upsertSupabaseRecord]);

  useEffect(() => {
    if (activeChannelId !== 'assistant' && !channels.some((channel) => channel.id === activeChannelId)) {
      setActiveChannelId('general');
    }
  }, [channels, activeChannelId]);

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
    const set = new Set();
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
      project: payload.project || '',
      channelId: payload.channelId || (activeChannelId === 'assistant' ? 'general' : activeChannelId),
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

  const handleAddExampleTasks = async () => {
    const examples = [
      {
        title: 'Plan a project kickoff',
        description: 'Write down the goal, invite the right people, and outline the first steps.',
        priority: 'High',
        deadlineOffset: 3
      },
      {
        title: 'Share a weekly progress update',
        description: 'Summarize what is done, what is next, and where the team needs help.',
        priority: 'Medium',
        deadlineOffset: 5
      },
      {
        title: 'Review the next project milestone',
        description: 'Check the upcoming milestone and confirm its tasks have clear owners.',
        priority: 'Low',
        deadlineOffset: 7
      }
    ];
    const createdAt = Date.now();
    const exampleTasks = examples.map((example, index) => ({
      id: `t-example-${createdAt}-${index}`,
      title: example.title,
      description: example.description,
      notes: example.description,
      project: 'Getting started',
      channelId: 'general',
      assignees: [currentMember.id],
      priority: example.priority,
      status: 'To do',
      startDate: getLocalISODate(0),
      deadline: getLocalISODate(example.deadlineOffset),
      deadlineTime: '17:00',
      durationMinutes: 45,
      estimatedHours: 1,
      recurrence: 'One-time',
      progress: 0,
      links: [],
      attachments: [],
      comments: [],
      isExample: true,
      history: [{
        id: `h-example-${createdAt}-${index}`,
        actor: currentMember.name,
        action: 'Added example task',
        timestamp: createdAt + index
      }]
    }));

    setTasks((previous) => [...exampleTasks, ...previous]);
    setUndoStack((previous) => [
      ...previous,
      ...exampleTasks.map((task) => ({ type: 'create_task', task }))
    ]);
    markSaved();
    await Promise.all(exampleTasks.map((task) => upsertSupabaseRecord('tasks', task.id, task)));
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

    const migratingGuest = isGuest;
    if (migratingGuest && typeof window !== 'undefined') {
      const snapshot = buildGuestSnapshot();
      window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(snapshot));
      window.localStorage.setItem(GUEST_MIGRATION_KEY, JSON.stringify(snapshot));
    }

    try {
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
    } catch (error) {
      if (migratingGuest && typeof window !== 'undefined') {
        window.localStorage.removeItem(GUEST_MIGRATION_KEY);
      }
      throw error;
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
  };

  const ensureTaskDiscussionChannel = async (task) => {
    const channelId = `task-${task.id}`;
    const existingChannel = channels.find((channel) => channel.taskId === task.id || channel.id === channelId);
    const channel = {
      ...(existingChannel || {}),
      id: channelId,
      name: task.title,
      taskId: task.id,
      workspaceId: activeWorkspaceId,
      createdBy: existingChannel?.createdBy || currentMember.id,
      createdAt: existingChannel?.createdAt || Date.now()
    };
    const isNewChannel = !existingChannel;
    setChannels((previous) => {
      const found = previous.some((item) => item.id === channelId);
      return found
        ? previous.map((item) => (item.id === channelId ? channel : item))
        : [...previous, channel];
    });
    if (isNewChannel || existingChannel.name !== channel.name || existingChannel.workspaceId !== activeWorkspaceId) {
      await upsertSupabaseRecord('channels', channelId, channel);
    }

    const migratedComments = (task.comments || []).map((comment) => ({
      id: `discussion-${comment.id}`,
      channelId,
      taskRefId: task.id,
      senderId: comment.authorId || 'unknown',
      senderName: comment.authorName || 'Workspace member',
      text: comment.text,
      createdAt: comment.createdAt || Date.now()
    }));
    const missingMessages = migratedComments.filter((message) => !messages.some((item) => item.id === message.id));
    if (missingMessages.length) {
      setMessages((previous) => [...previous, ...missingMessages]);
      await Promise.all(missingMessages.map((message) => upsertSupabaseRecord('messages', message.id, message)));
    }
    return channel;
  };

  const handleAddComment = async (taskId, text) => {
    const existing = tasks.find((t) => t.id === taskId);
    if (!existing || !text.trim()) return;
    const channel = await ensureTaskDiscussionChannel(existing);
    const createdAt = Date.now();
    const newComment = {
      id: `c-${createdAt}`,
      authorId: currentMember.id,
      authorName: currentMember.name,
      text,
      createdAt
    };
    const nextComments = [...(existing.comments || []), newComment];
    const message = {
      id: `discussion-${newComment.id}`,
      channelId: channel.id,
      taskRefId: taskId,
      senderId: currentMember.id,
      senderName: currentMember.name,
      text,
      createdAt
    };
    setMessages((previous) => [...previous, message]);
    await upsertSupabaseRecord('messages', message.id, message);
    await handleUpdateTask(taskId, { channelId: channel.id, comments: nextComments }, 'Added a discussion message');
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
    const text = messageDraft.trim();
    if (activeChannelId === 'assistant') {
      if (!text) return;
      const userMessage = {
        id: `msg-${Date.now()}`,
        channelId: 'assistant',
        senderId: currentMember.id,
        senderName: currentMember.name,
        text,
        createdAt: Date.now()
      };
      const conversation = [...messages.filter((message) => message.channelId === 'assistant'), userMessage]
        .slice(-12)
        .map((message) => ({
          role: message.senderId === 'cadence-ai' ? 'assistant' : 'user',
          text: message.text
        }));
      setMessages((prev) => [...prev, userMessage]);
      setMessageDraft('');
      await upsertSupabaseRecord('messages', userMessage.id, userMessage);

      try {
        const { data: sessionData } = supabase ? await supabase.auth.getSession() : { data: null };
        const headers = { 'Content-Type': 'application/json' };
        if (sessionData?.session?.access_token) {
          headers.Authorization = `Bearer ${sessionData.session.access_token}`;
        }
        const response = await fetch('/api/ai/chat', {
          method: 'POST',
          headers,
          body: JSON.stringify({ messages: conversation })
        });
        const result = await response.json();
        if (!response.ok || !result?.reply) {
          throw new Error(result?.error || 'The assistant could not reply. Try again.');
        }
        const assistantMessage = {
          id: `msg-${Date.now()}-assistant`,
          channelId: 'assistant',
          senderId: 'cadence-ai',
          senderName: 'Cadence AI',
          text: result.reply,
          createdAt: Date.now()
        };
        setMessages((prev) => [...prev, assistantMessage]);
        await upsertSupabaseRecord('messages', assistantMessage.id, assistantMessage);
      } catch (error) {
        const assistantMessage = {
          id: `msg-${Date.now()}-assistant-error`,
          channelId: 'assistant',
          senderId: 'cadence-ai',
          senderName: 'Cadence AI',
          text: error.message || 'The assistant could not reply. Try again.',
          createdAt: Date.now(),
          error: true
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
      return;
    }

    if (!text && !attachedTaskRefId) return;
    const id = `msg-${Date.now()}`;
    const msg = {
      id,
      channelId: activeChannelId,
      senderId: currentMember.id,
      senderName: currentMember.name,
      text,
      taskRefId: attachedTaskRefId || null,
      createdAt: Date.now()
    };
    setMessages((prev) => [...prev, msg]);
    setMessageDraft('');
    setAttachedTaskRefId('');
    await upsertSupabaseRecord('messages', id, msg);

    const taskChannel = channels.find((channel) => channel.id === activeChannelId && channel.taskId);
    const linkedTask = taskChannel && tasks.find((task) => task.id === taskChannel.taskId);
    if (linkedTask && text) {
      const discussionComment = {
        id: `c-${id}`,
        authorId: currentMember.id,
        authorName: currentMember.name,
        text,
        createdAt: msg.createdAt
      };
      await handleUpdateTask(
        linkedTask.id,
        { channelId: taskChannel.id, comments: [...(linkedTask.comments || []), discussionComment] },
        'Added a discussion message'
      );
    }
  };

  const handleCreateChannel = async (rawName) => {
    const name = rawName.trim().replace(/^#+/, '').trim();
    if (!name) return false;
    if (channels.some((channel) => channel.name.toLowerCase() === name.toLowerCase())) return false;

    const channel = {
      id: `ch-${Date.now()}`,
      name,
      workspaceId: activeWorkspaceId,
      createdBy: currentMember.id,
      createdAt: Date.now()
    };
    setChannels((previous) => [...previous, channel]);
    setActiveChannelId(channel.id);
    await upsertSupabaseRecord('channels', channel.id, channel);
    return true;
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
    setActiveView('taskDetail', taskId);
  };

  return {
    activeView,
    setActiveView,
    detailOriginView,
    setDetailOriginView,
    user,
    setUser,
    isGuest,
    guestMigrationError,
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
    channels,
    ensureTaskDiscussionChannel,
    setChannels,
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
    handleCreateChannel,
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
