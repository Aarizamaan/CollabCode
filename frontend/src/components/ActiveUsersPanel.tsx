import type { UserPresence } from '../types';

interface ActiveUsersPanelProps {
  users: UserPresence[];
  currentUsername: string;
}

export function ActiveUsersPanel({ users, currentUsername }: ActiveUsersPanelProps) {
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
    <div className="pc-panel rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-[var(--pc-sage)] rounded-full" />
          <h3 className="font-mono-code text-[11px] uppercase tracking-wider text-[var(--pc-text-secondary)]">
            Active Peers ({uniqueUsers.length})
          </h3>
        </div>
      </div>

      <div className="space-y-1.5">
        {uniqueUsers.length === 0 ? (
          <p className="text-xs text-[var(--pc-text-muted)]">No peers connected</p>
        ) : (
          uniqueUsers.map(({ user, tabs }) => (
            <div
              key={user.username}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-[var(--pc-bg)] border border-[var(--pc-border)]"
            >
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
                style={{ backgroundColor: user.color }}
              >
                {user.username.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-[var(--pc-text)] truncate flex items-center gap-1.5">
                  <span className="truncate font-medium">{user.username}</span>
                  {user.username === currentUsername && (
                    <span className="text-[var(--pc-text-muted)] text-[11px]">(you)</span>
                  )}
                  {user.isHost && (
                    <span className="text-[10px] font-mono-code uppercase tracking-wide px-1.5 py-0.5 rounded bg-[var(--pc-amber)]/15 text-[var(--pc-amber)] border border-[var(--pc-amber)]/30">
                      Host
                    </span>
                  )}
                  {tabs > 1 && (
                    <span className="font-mono-code text-[10px] text-[var(--pc-text-muted)]">×{tabs}</span>
                  )}
                </p>
              </div>
              <div className="w-2 h-2 rounded-full shrink-0 bg-[var(--pc-sage)]" />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
