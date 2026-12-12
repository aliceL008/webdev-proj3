'use client';

import { Bell, Command, Undo2 } from 'lucide-react';

export default function AppHeader({
  activeView,
  setActiveView,
  workspaces,
  activeWorkspaceId,
  setActiveWorkspaceId,
  primaryNavItems,
  saveIndicator,
  handleUndo,
  undoStack,
  setShowJumpModal,
  unreadNotifCount,
  userProfile,
  isGuest
}) {
  return (
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200/90 px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('home')}
              className="inline-flex items-center gap-2 font-bold text-sm text-slate-900"
            >
              <span className="w-6 h-6 rounded-lg bg-[#1D63ED] text-white inline-flex items-center justify-center text-xs font-bold">
                C
              </span>
              <span>Cadence</span>
            </button>

            <select
              aria-label="Active workspace"
              value={activeWorkspaceId}
              onChange={(e) => setActiveWorkspaceId(e.target.value)}
              className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-1.5 hover:bg-slate-50 focus:outline-none focus:border-[#1D63ED] cursor-pointer"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {primaryNavItems.map(({ id, label, Icon }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveView(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                    active
                      ? 'bg-blue-50 text-[#1D63ED]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden xl:inline text-[11px] text-slate-400 mr-1">{saveIndicator}</span>

          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="Undo last action"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>

          <button
            onClick={() => setShowJumpModal(true)}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <Command className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline">Jump</span>
            <kbd className="text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
              ⌘K
            </kbd>
          </button>

          <button
            onClick={() => setActiveView('notifications')}
            title="Notifications"
            className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#1D63ED]" />
            )}
          </button>

          <button
            onClick={() => setActiveView('settings')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <span>{isGuest ? 'Guest · Sign in to save' : userProfile.displayName}</span>
          </button>
        </div>
      </header>

  );
}
