import type { UserPresence } from '../types';

interface ActiveUsersPanelProps {
  users: UserPresence[];
  currentUsername: string;
}

export function ActiveUsersPanel({ users, currentUsername }: ActiveUsersPanelProps) {
  // Collapse multi-tab connections by username while keeping tab count visible
  const grouped = new Map<string, { user: UserPresence; tabs: number }>();
  for (const u of users) {
    const existing = grouped.get(u.username);
    if (existing) {
      existing.tabs += 1;
      if (u.isHost) existing.user = u;
    } else {
      grouped.set(u.username, { user: u, tabs: 1 });
    }
  }
  const uniqueUsers = Array.from(grouped.values());

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-2 h-2 bg-emerald-400 rounded-full" />
        <h3 className="text-sm font-medium text-gray-300">
          Active Users ({uniqueUsers.length})
        </h3>
      </div>

      <div className="space-y-2">
        {uniqueUsers.length === 0 ? (
          <p className="text-xs text-gray-500">No users connected</p>
        ) : (
          uniqueUsers.map(({ user, tabs }) => (
            <div
              key={user.username}
              className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-gray-800/50 transition-colors"
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-medium shrink-0"
                style={{ backgroundColor: user.color }}
              >
                {user.username.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-200 truncate flex items-center gap-1.5">
                  <span className="truncate">{user.username}</span>
                  {user.username === currentUsername && (
                    <span className="text-gray-500 text-xs">(you)</span>
                  )}
                  {user.isHost && (
                    <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800/60">
                      Host
                    </span>
                  )}
                  {tabs > 1 && (
                    <span className="text-[10px] text-gray-500">×{tabs}</span>
                  )}
                </p>
              </div>
              <div className="w-2 h-2 rounded-full shrink-0 bg-emerald-400" />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
