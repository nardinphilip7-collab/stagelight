"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { Bell, CheckCheck, MessageCircle, Briefcase, UserCheck, Info } from "lucide-react";

interface Notification {
  id: number;
  type: string;
  body: string;
  read: boolean;
  created_at: string;
}

function relativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

const TYPE_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  stage_change:         { label: "Pipeline Update",     icon: Briefcase,     color: "text-amber-700 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-500/10 border border-amber-200/50 dark:border-transparent" },
  connection_request:   { label: "Connection Request",  icon: UserCheck,     color: "text-blue-700 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-500/10 border border-blue-200/50 dark:border-transparent" },
  connection_accepted:  { label: "Connection Accepted", icon: UserCheck,     color: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/50 dark:border-transparent" },
  message:              { label: "New Message",         icon: MessageCircle, color: "text-purple-700 dark:text-purple-400", bg: "bg-purple-50 dark:bg-purple-500/10 border border-purple-200/50 dark:border-transparent" },
  system:               { label: "System",              icon: Info,          color: "text-zinc-700 dark:text-zinc-300", bg: "bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-200/50 dark:border-transparent" },
};

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getUser()) { router.replace("/login"); return; }
    apiClient.get<Notification[]>("/notifications/")
      .then(setNotifications)
      .catch(console.error)
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function markRead(id: number) {
    await apiClient.patch(`/notifications/${id}/`, { read: true });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }

  async function markAllRead() {
    const unread = notifications.filter(n => !n.read);
    await Promise.all(unread.map(n => apiClient.patch(`/notifications/${n.id}/`, { read: true })));
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  function getConfig(type: string) {
    return TYPE_CONFIG[type] ?? TYPE_CONFIG.system;
  }

  return (
    <div className="min-h-screen bg-[var(--as-bg)] font-outfit text-[var(--as-text)]">
      <style>{`
        .glass-panel {
            background: var(--as-glass);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(77, 71, 50, 0.3);
        }
        .spotlight-hover:hover {
            box-shadow: 0 0 15px rgba(184, 151, 90, 0.2);
            border-color: #705d00;
        }
      `}</style>
      <div className="max-w-3xl mx-auto px-6 py-12">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[rgba(112,93,0,0.1)] flex items-center justify-center border border-[rgba(112,93,0,0.2)]">
              <Bell className="w-7 h-7 text-[var(--as-accent)]" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold text-[var(--as-text)] tracking-tight m-0">
                Notifications
              </h1>
              <p className="text-[var(--as-text-secondary)] text-sm mt-1 font-medium">
                {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}` : "You're all caught up!"}
              </p>
            </div>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-[var(--as-text-secondary)]/30 bg-[var(--as-surface)] hover:bg-[var(--as-surface-2)] hover:border-[var(--as-accent)]/50 text-[var(--as-text)] text-sm font-semibold transition-all cursor-pointer spotlight-hover"
            >
              <CheckCheck className="w-4 h-4 text-[var(--as-accent)]" />
              Mark all as read
            </button>
          )}
        </div>

        {/* List */}
        <div className="glass-panel rounded-[24px] overflow-hidden shadow-2xl">
          {loading ? (
            <div className="text-center py-20">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--as-accent)] to-[#544600] mx-auto mb-4 animate-pulse opacity-50" />
              <p className="text-[var(--as-text-secondary)] text-sm font-medium">Loading your notifications...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-24 px-8">
              <Bell className="w-12 h-12 text-[var(--as-text-secondary)] mx-auto mb-4 opacity-20" />
              <p className="text-[var(--as-text-secondary)] text-base font-medium">No notifications yet.</p>
            </div>
          ) : (
            <ul className="m-0 p-0 list-none flex flex-col">
              {notifications.map((notif, i) => {
                const cfg = getConfig(notif.type);
                const Icon = cfg.icon;
                const isUnread = !notif.read;
                
                return (
                  <li
                    key={notif.id}
                    onClick={() => isUnread && markRead(notif.id)}
                    className={`flex items-start gap-4 p-6 transition-all border-b border-[var(--as-surface-2)]/50 last:border-b-0
                      ${isUnread ? 'bg-[rgba(112,93,0,0.03)] cursor-pointer hover:bg-[rgba(112,93,0,0.06)] border-l-2 border-l-[var(--as-accent)]' : 'bg-transparent border-l-2 border-l-transparent'}
                    `}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg} border border-[rgb(var(--as-fg-rgb)/0.05)]`}>
                      <Icon className={`w-6 h-6 ${cfg.color}`} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className={`text-xs font-bold uppercase tracking-wider ${cfg.color}`}>
                          {cfg.label}
                        </span>
                        <span className="text-xs text-[var(--as-text-secondary)] font-semibold opacity-90">
                          • {relativeTime(notif.created_at)}
                        </span>
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-[var(--as-accent)] ml-auto shadow-[0_0_8px_rgba(112,93,0,0.5)] animate-pulse" />
                        )}
                      </div>
                      <p className={`text-[15px] m-0 leading-relaxed ${isUnread ? 'text-[var(--as-text)] font-semibold' : 'text-[var(--as-text)]/85 font-medium'}`}>
                        {notif.body.split('||')[0]}
                      </p>
                      {notif.type === 'connection_request' && (
                        <button 
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            const talentId = notif.body.split('||')[1];
                            if (talentId) {
                              if (talentId.startsWith('hirer:')) {
                                router.push(`/profile/hirer/${talentId.split(':')[1]}`);
                              } else {
                                router.push(`/profile/${talentId}`);
                              }
                            } else {
                              router.push('/network'); 
                            }
                          }} 
                          className="mt-3 px-4 py-1.5 bg-[var(--as-accent)]/10 text-[var(--as-accent)] border border-[var(--as-accent)]/20 rounded-lg text-sm font-semibold hover:bg-[var(--as-accent)]/20 transition-colors"
                        >
                          View Profile
                        </button>
                      )}
                      {notif.type === 'message' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const senderId = notif.body.split('||')[1];
                            router.push(senderId ? `/messages?with=${senderId}` : '/messages');
                          }}
                          className="mt-3 px-4 py-1.5 bg-[var(--as-accent)]/10 text-[var(--as-accent)] border border-[var(--as-accent)]/20 rounded-lg text-sm font-semibold hover:bg-[var(--as-accent)]/20 transition-colors"
                        >
                          Open chat
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
