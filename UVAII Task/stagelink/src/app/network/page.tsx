"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api";
import { getUser } from "@/lib/auth";
import {
  X, Filter, ChevronDown, SlidersHorizontal, Compass, Film, User, Users,
  ClipboardCheck, MessageCircle, Check, UserMinus, UserPlus,
  Drama, Clapperboard, Sparkles, Video,
} from "lucide-react";

interface Connection {
  id: number;
  from_user: number;
  from_user_email: string;
  to_user: number;
  to_user_email: string;
  status: string;
  created_at: string;
}

interface TalentProfile {
  id: string;
  user: number;
  name: string;
  category: string;
  avatar: string;
  followers: number;
  owner: number | null;
}

export default function NetworkPage() {
  const router = useRouter();
  const currentUser = getUser();
  const [loading, setLoading] = useState(true);
  const [allTalents, setAllTalents] = useState<TalentProfile[]>([]);
  const [myProfile, setMyProfile] = useState<TalentProfile | null>(null);
  const [connections, setConnections] = useState<Connection[]>([]);
  
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All Talent");
  const [visibleCount, setVisibleCount] = useState(15);

  useEffect(() => {
    if (!currentUser) { router.replace("/login"); return; }
    Promise.all([
      apiClient.get<Connection[]>('/connections/'),
      apiClient.get<TalentProfile[]>('/talents/?mine=true'),
      apiClient.get<TalentProfile[]>('/talents/')
    ])
      .then(([conns, myProfData, allTalentsData]) => {
        setConnections(conns);
        const myProf = myProfData[0] || null;
        setMyProfile(myProf);
        setAllTalents(allTalentsData.filter(t => String(t.owner) !== String(currentUser.user_id)));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  function initials(str: string) {
    return str ? str.slice(0, 2).toUpperCase() : "??";
  }

  const [connectConfirm, setConnectConfirm] = useState<number | null>(null);

  async function handleConnect(e: React.MouseEvent, talentUser: number) {
    e.stopPropagation();
    setConnectConfirm(talentUser);
  }

  async function confirmConnect() {
    if (!connectConfirm) return;
    try {
      const conn = await apiClient.post<Connection>('/connections/', { to_user: connectConfirm });
      setConnections(prev => [...prev, conn]);
    } catch (err) {
      console.error(err);
    } finally {
      setConnectConfirm(null);
    }
  }

  const getConnection = (talentUser: number) => {
    return connections.find(c =>
      (String(c.from_user) === String(currentUser?.user_id) && String(c.to_user) === String(talentUser)) ||
      (String(c.from_user) === String(talentUser) && String(c.to_user) === String(currentUser?.user_id))
    ) || null;
  };

  async function handleAcceptConnection(e: React.MouseEvent, connId: number) {
    e.stopPropagation();
    try {
      await apiClient.patch(`/connections/${connId}/accept/`, {});
      setConnections(prev => prev.map(c => c.id === connId ? { ...c, status: 'accepted' } : c));
    } catch (err) {
      console.error(err);
    }
  }

  const [withdrawConfirm, setWithdrawConfirm] = useState<number | null>(null);

  async function handleWithdrawConnection(e: React.MouseEvent, connId: number) {
    e.stopPropagation();
    setWithdrawConfirm(connId);
  }

  async function confirmWithdraw() {
    if (!withdrawConfirm) return;
    try {
      await apiClient.delete(`/connections/${withdrawConfirm}/`);
      setConnections(prev => prev.filter(c => c.id !== withdrawConfirm));
    } catch (err) {
      console.error(err);
    } finally {
      setWithdrawConfirm(null);
    }
  }

  // Derived State
  const recommendedTalents = allTalents.filter(t => myProfile && t.category === myProfile.category && t.category !== "");
  
  const filteredTalents = allTalents.filter(t => {
    if (activeCategory === "All Talent") return true;
    if (activeCategory === "Actors") return t.category?.toLowerCase().includes("actor");
    if (activeCategory === "Directors") return t.category?.toLowerCase().includes("director");
    if (activeCategory === "VFX Artists") return t.category?.toLowerCase().includes("vfx") || t.category?.toLowerCase().includes("visual");
    if (activeCategory === "Cinematographers") return t.category?.toLowerCase().includes("cinema") || t.category?.toLowerCase().includes("camera");
    return true;
  });

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600&display=swap');

        .font-display { font-family: var(--font-display); }
        .font-outfit { font-family: 'Outfit', sans-serif; }

        .glass-card {
            background: var(--as-glass);
            backdrop-filter: blur(20px);
            border: 1px solid rgb(var(--as-fg-rgb)/0.05);
        }
        .spotlight-glow:hover {
            box-shadow: 0 0 15px rgba(112,93,0, 0.3);
        }
        .role-chip {
            background: var(--as-surface);
            border-left: 4px solid var(--as-accent);
        }
        .custom-scrollbar::-webkit-scrollbar {
            width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
            background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
            background: var(--as-surface-2);
            border-radius: 10px;
        }
      `}} />

      <div className="bg-[var(--as-bg)] text-[var(--as-text)] font-outfit text-[16px] leading-[1.6] min-h-screen">
        
        {/* Filter Modal Overlay */}
        {isFilterOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
            <div className="relative w-full max-w-md bg-[var(--as-surface-2)]/90 backdrop-blur-2xl border border-[rgb(var(--as-fg-rgb)/0.1)] rounded-2xl p-6 md:p-8 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
              
              <button 
                onClick={() => setIsFilterOpen(false)}
                className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full bg-[rgb(var(--as-fg-rgb)/0.05)] hover:bg-[rgb(var(--as-fg-rgb)/0.1)] border border-[rgb(var(--as-fg-rgb)/0.1)] text-[var(--as-text-secondary)] hover:text-[var(--as-text)] transition-all"
              >
                <X className="w-[18px] h-[18px]" />
              </button>

              {/* Header */}
              <div className="flex items-center gap-4 mb-2 pb-6 border-b border-[rgb(var(--as-fg-rgb)/0.05)]">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--as-accent)]/20 to-[var(--as-accent)]/5 border border-[var(--as-accent)]/20 flex items-center justify-center shadow-[0_0_15px_rgba(112,93,0,0.1)]">
                  <Filter className="text-[var(--as-accent)] w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-display text-[var(--as-text)] text-[22px] font-bold tracking-tight">Filters</h3>
                  <p className="text-xs text-[var(--as-text-secondary)] font-outfit mt-0.5">Refine your search</p>
                </div>
              </div>

              {/* Craft Filter */}
              <div className="space-y-4 pt-4">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--as-accent)]/50"></div>
                  <p className="font-outfit font-semibold text-[11px] text-[var(--as-text)] uppercase tracking-[0.15em]">Primary Craft</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  {[
                    { label: "All Talent", icon: Users },
                    { label: "Actors", icon: Drama },
                    { label: "Directors", icon: Clapperboard },
                    { label: "VFX Artists", icon: Sparkles },
                    { label: "Cinematographers", icon: Video }
                  ].map((craft) => (
                    <button
                      key={craft.label}
                      onClick={() => { setActiveCategory(craft.label); setVisibleCount(15); }}
                      className={`flex items-center gap-3 px-4 py-3 text-left rounded-r-lg transition-all group border-l-2 ${
                        activeCategory === craft.label 
                          ? "bg-gradient-to-r from-[var(--as-accent)]/10 to-transparent border-[var(--as-accent)] text-[var(--as-accent)] font-bold" 
                          : "border-transparent text-[var(--as-text-secondary)] hover:text-[var(--as-text)] hover:bg-[rgb(var(--as-fg-rgb)/0.05)] hover:border-[rgb(var(--as-fg-rgb)/0.2)]"
                      }`}
                    >
                      <craft.icon className={`w-5 h-5 ${activeCategory === craft.label ? "" : "text-[var(--as-text-muted)] group-hover:text-[var(--as-text)] transition-colors"}`} />
                      <span className="font-outfit text-sm">{craft.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Union Status */}
              <div className="space-y-4 pt-4">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--as-text-secondary)]/30"></div>
                  <p className="font-outfit font-semibold text-[11px] text-[var(--as-text)] uppercase tracking-[0.15em]">Union Status</p>
                </div>
                <div className="flex flex-col gap-2.5">
                  {['SAG-AFTRA', 'Non-Union', 'Equity'].map((union, i) => (
                    <label key={union} className="flex items-center justify-between px-4 py-2.5 rounded-xl cursor-pointer hover:bg-[rgb(var(--as-fg-rgb)/0.03)] border border-transparent hover:border-[rgb(var(--as-fg-rgb)/0.05)] transition-all group">
                      <span className="font-outfit text-sm text-[var(--as-text-secondary)] group-hover:text-[var(--as-text)] transition-colors">{union}</span>
                      <div className="relative flex items-center justify-center">
                        <input defaultChecked={i === 0} className="peer sr-only" type="checkbox"/>
                        <div className="w-5 h-5 rounded-[6px] border border-[#4d4732] bg-[var(--as-bg)] peer-checked:bg-[var(--as-accent)] peer-checked:border-[var(--as-accent)] transition-colors flex items-center justify-center">
                          <svg className="w-3.5 h-3.5 text-[var(--as-bg)] opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Location */}
              <div className="space-y-4 pt-4">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--as-text-secondary)]/30"></div>
                  <p className="font-outfit font-semibold text-[11px] text-[var(--as-text)] uppercase tracking-[0.15em]">Location Hubs</p>
                </div>
                <div className="relative">
                  <select className="w-full bg-[var(--as-bg)]/80 backdrop-blur-md appearance-none border border-[#4d4732]/50 hover:border-[#4d4732] rounded-xl px-4 py-3.5 text-sm text-[var(--as-text)] focus:border-[var(--as-accent)]/50 focus:ring-1 focus:ring-[var(--as-accent)]/50 transition-all outline-none font-outfit shadow-inner cursor-pointer">
                    <option>Global Hubs</option>
                    <option>Los Angeles (LA)</option>
                    <option>New York City (NYC)</option>
                    <option>London</option>
                    <option>Vancouver</option>
                  </select>
                  <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-[var(--as-text-muted)]">
                    <ChevronDown className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Experience */}
              <div className="space-y-4 pt-4">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--as-text-secondary)]/30"></div>
                  <p className="font-outfit font-semibold text-[11px] text-[var(--as-text)] uppercase tracking-[0.15em]">Experience Level</p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button className="px-4 py-2 bg-[var(--as-surface-2)]/50 border border-[rgb(var(--as-fg-rgb)/0.05)] rounded-xl text-[13px] font-outfit text-[var(--as-text-secondary)] hover:border-[var(--as-accent)]/50 hover:text-[var(--as-text)] hover:bg-[var(--as-accent)]/5 transition-all">Emerging</button>
                  <button className="px-4 py-2 bg-[var(--as-accent)]/10 border border-[var(--as-accent)]/30 rounded-xl text-[13px] font-outfit font-medium text-[var(--as-accent-hover)] shadow-[0_0_10px_rgba(112,93,0,0.1)]">Mid-Career</button>
                  <button className="px-4 py-2 bg-[var(--as-surface-2)]/50 border border-[rgb(var(--as-fg-rgb)/0.05)] rounded-xl text-[13px] font-outfit text-[var(--as-text-secondary)] hover:border-[var(--as-accent)]/50 hover:text-[var(--as-text)] hover:bg-[var(--as-accent)]/5 transition-all">Veteran</button>
                </div>
              </div>

              <button 
                onClick={() => setIsFilterOpen(false)}
                className="mt-8 w-full bg-gradient-to-r from-[var(--as-accent)] to-[#e9c400] text-[#705e00] hover:shadow-[0_0_20px_rgba(112,93,0,0.3)] font-outfit font-bold tracking-wide text-[14px] py-4 rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              >
                Apply Filters
              </button>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="px-[20px] md:px-[64px] max-w-[1600px] mx-auto py-12">
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <h1 className="font-display text-[40px] md:text-[48px] leading-[1.2] font-bold text-[var(--as-text)] mb-2">Talent Directory</h1>
              <p className="font-outfit text-[18px] text-[var(--as-text-secondary)]">Showing {filteredTalents.length} Professionals</p>
            </div>
            <div className="flex items-center gap-4 bg-[var(--as-surface-2)] p-1 rounded-xl border border-[rgb(var(--as-fg-rgb)/0.05)]">
              <button
                onClick={() => setIsFilterOpen(true)}
                className="flex items-center gap-2 p-2 px-4 bg-[var(--as-bg)] hover:bg-[rgb(var(--as-fg-rgb)/0.05)] border border-[rgb(var(--as-fg-rgb)/0.1)] text-[var(--as-text-secondary)] hover:text-[var(--as-accent)] rounded-lg transition-all font-outfit text-sm font-semibold"
              >
                <SlidersHorizontal className="w-[18px] h-[18px]" />
                Filter
              </button>
            </div>
          </header>

          {/* Recommended Section (Only shows if they have matches and aren't heavily filtering) */}
          {!loading && recommendedTalents.length > 0 && activeCategory === "All Talent" && (
            <div className="mb-16">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1.5 h-6 rounded-full bg-gradient-to-b from-[var(--as-accent)] to-[#e9c400]"></div>
                <h2 className="font-display text-[24px] font-bold text-[var(--as-text)]">Recommended For You</h2>
                <span className="ml-2 px-3 py-1 bg-[var(--as-accent)]/10 border border-[var(--as-accent)]/20 rounded-full text-[11px] font-outfit text-[var(--as-accent-hover)] uppercase tracking-wider">Similar Craft</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-[24px]">
                {recommendedTalents.slice(0, 4).map((talent) => (
                  <TalentCard key={talent.id} talent={talent} initials={initials} router={router} handleConnect={handleConnect} handleWithdraw={handleWithdrawConnection} getConnection={getConnection} handleAccept={handleAcceptConnection} currentUser={currentUser} />
                ))}
              </div>
            </div>
          )}

          {/* All Talent Section */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <h2 className="font-display text-[24px] font-bold text-[var(--as-text)]">{activeCategory === "All Talent" ? "Explore Network" : activeCategory}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-[24px]">
              {loading ? (
                <p className="text-[var(--as-text-secondary)] font-outfit">Loading talent directory...</p>
              ) : filteredTalents.slice(0, visibleCount).map((talent) => (
                <TalentCard key={talent.id} talent={talent} initials={initials} router={router} handleConnect={handleConnect} handleWithdraw={handleWithdrawConnection} getConnection={getConnection} handleAccept={handleAcceptConnection} currentUser={currentUser} />
              ))}
            </div>
          </div>

          {/* Pagination / Load More */}
          {!loading && filteredTalents.length > visibleCount && (
            <div className="mt-16 flex justify-center">
              <button
                onClick={() => setVisibleCount(c => c + 15)}
                className="group flex items-center gap-3 px-8 py-4 border border-[rgb(var(--as-fg-rgb)/0.1)] rounded-full text-[var(--as-text-secondary)] hover:text-[var(--as-accent)] hover:border-[var(--as-accent)] transition-all"
              >
                <span className="font-outfit font-semibold text-[14px]">Load More Talent</span>
                <ChevronDown className="w-5 h-5 transition-transform group-hover:translate-y-1" />
              </button>
            </div>
          )}
        </main>

        {/* Mobile BottomNavBar */}
        <nav className="md:hidden fixed bottom-0 left-0 w-full bg-[var(--as-surface-2)]/90 backdrop-blur-2xl border-t border-[rgb(var(--as-fg-rgb)/0.1)] px-6 py-3 flex justify-between items-center z-50">
          <button onClick={() => router.push('/explore')} className="flex flex-col items-center gap-1 text-[var(--as-text-secondary)] hover:text-[var(--as-text)] transition-colors">
            <Compass className="w-5 h-5" />
            <span className="text-[10px] font-outfit">Discover</span>
          </button>
          <button onClick={() => router.push('/opportunities')} className="flex flex-col items-center gap-1 text-[var(--as-text-secondary)] hover:text-[var(--as-text)] transition-colors">
            <Film className="w-5 h-5" />
            <span className="text-[10px] font-outfit">Projects</span>
          </button>
          <button onClick={() => router.push(`/profile/${currentUser?.user_id}`)} className="flex flex-col items-center gap-1 text-[var(--as-accent)]">
            <User className="w-5 h-5" />
            <span className="text-[10px] font-bold font-outfit">Profile</span>
          </button>
          <button onClick={() => router.push('/manage-gigs')} className="flex flex-col items-center gap-1 text-[var(--as-text-secondary)] hover:text-[var(--as-text)] transition-colors">
            <ClipboardCheck className="w-5 h-5" />
            <span className="text-[10px] font-outfit">Castings</span>
          </button>
        </nav>

        {connectConfirm && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
            <div className="relative w-full max-w-sm bg-[var(--as-surface-2)]/90 backdrop-blur-2xl border border-[rgb(var(--as-fg-rgb)/0.1)] rounded-2xl p-6 shadow-2xl">
              <h3 className="font-display text-[var(--as-text)] text-xl font-bold mb-2">Send Connection Request</h3>
              <p className="text-[var(--as-text-secondary)] font-outfit text-sm mb-6">Are you sure you want to connect with this talent?</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setConnectConfirm(null)}
                  className="flex-1 py-2.5 rounded-full border border-[rgb(var(--as-fg-rgb)/0.1)] text-[var(--as-text-secondary)] hover:text-[var(--as-text)] hover:bg-[rgb(var(--as-fg-rgb)/0.05)] transition-all font-outfit text-sm font-semibold"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmConnect}
                  className="flex-1 py-2.5 rounded-full bg-[#ffd700] text-[#705e00] hover:brightness-95 transition-all font-outfit text-sm font-semibold shadow-lg shadow-[#ffd700]/20"
                >
                  Connect
                </button>
              </div>
            </div>
          </div>
        )}

        {withdrawConfirm && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
            <div className="relative w-full max-w-sm bg-[var(--as-surface-2)]/90 backdrop-blur-2xl border border-[rgb(var(--as-fg-rgb)/0.1)] rounded-2xl p-6 shadow-2xl">
              <h3 className="font-display text-[var(--as-text)] text-xl font-bold mb-2">Withdraw Request</h3>
              <p className="text-[var(--as-text-secondary)] font-outfit text-sm mb-6">Are you sure you want to withdraw this connection request? This action cannot be undone.</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setWithdrawConfirm(null)}
                  className="flex-1 py-2.5 rounded-full border border-[rgb(var(--as-fg-rgb)/0.1)] text-[var(--as-text-secondary)] hover:text-[var(--as-text)] hover:bg-[rgb(var(--as-fg-rgb)/0.05)] transition-all font-outfit text-sm font-semibold"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmWithdraw}
                  className="flex-1 py-2.5 rounded-full bg-[#e10111] text-white hover:brightness-110 transition-all font-outfit text-sm font-semibold shadow-lg shadow-[#e10111]/20"
                >
                  Withdraw
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </>
  );
}

// Extracted TalentCard component for clean reuse
function TalentCard({ talent, initials, router, handleConnect, handleWithdraw, getConnection, handleAccept, currentUser }: any) {
  const rawConn = getConnection ? getConnection(talent.owner) : null;
  const connStatus = rawConn ? String(rawConn.status).toUpperCase() : null; // 'PENDING' | 'ACCEPTED' | null
  const isIncoming = rawConn && String(rawConn.to_user) === String(currentUser?.user_id);
  const isSelf = currentUser && String(talent.owner) === String(currentUser.user_id);
  const goToProfile = () => router.push(`/profile/${talent.id}`);

  return (
    <div className="group flex flex-col h-full rounded-2xl overflow-hidden bg-[var(--as-surface)] border border-[rgb(var(--as-fg-rgb)/0.08)] shadow-[0_1px_3px_rgba(25,28,29,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_-8px_rgba(25,28,29,0.16)] hover:border-[var(--as-accent)]/40">
      {/* Headshot */}
      <button
        onClick={goToProfile}
        className="relative block aspect-[4/5] w-full overflow-hidden bg-[var(--as-surface-2)] text-left cursor-pointer"
        aria-label={`View ${talent.name}'s profile`}
      >
        {talent.avatar ? (
          <img
            alt={talent.name}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            src={talent.avatar}
          />
        ) : (
          /* No avatar — bright gradient with initials */
          <div
            className="absolute inset-0 flex items-center justify-center transition-transform duration-500 group-hover:scale-105"
            style={{
              background:
                'linear-gradient(150deg, #ffffff 0%, #f3f4f5 45%, rgba(255,215,0,0.22) 100%)',
            }}
          >
            <span className="font-display font-extrabold text-[64px] leading-none select-none text-[var(--as-accent)]/85">
              {initials(talent.name)}
            </span>
          </div>
        )}

        {/* Soft top scrim so the category chip stays legible over any photo */}
        <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent pointer-events-none" />

        {/* Category chip */}
        {talent.category && (
          <span className="absolute top-3 left-3 max-w-[calc(100%-1.5rem)] truncate bg-[var(--as-surface)]/90 text-[var(--as-text)] px-2.5 py-1 rounded-full text-[11px] font-semibold font-outfit backdrop-blur-md shadow-sm">
            {talent.category}
          </span>
        )}

        {/* Connection state pill */}
        {connStatus === 'ACCEPTED' && (
          <span className="absolute top-3 right-3 flex items-center gap-1 bg-[#1f8a4c] text-white px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide backdrop-blur-md shadow-sm">
            <Check className="w-3 h-3" /> Connected
          </span>
        )}
        {connStatus === 'PENDING' && (
          <span className="absolute top-3 right-3 bg-[var(--as-surface)]/90 text-[var(--as-text-secondary)] px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide backdrop-blur-md shadow-sm">
            {isIncoming ? 'Wants to connect' : 'Pending'}
          </span>
        )}
      </button>

      {/* Body */}
      <div className="p-5 flex flex-col flex-1">
        <button onClick={goToProfile} className="text-left cursor-pointer">
          <h3 className="font-display font-bold text-lg leading-tight text-[var(--as-text)] truncate group-hover:text-[var(--as-accent)] transition-colors">
            {talent.name}
          </h3>
          <p className="text-[var(--as-text-secondary)] font-outfit text-[13px] truncate">
            {talent.category || "Industry Professional"}
          </p>
        </button>

        <div className="flex items-center gap-1.5 mt-3 text-[var(--as-text-muted)]">
          <Users className="w-[14px] h-[14px]" />
          <span className="font-outfit text-[12px]">
            <span className="font-semibold text-[var(--as-text-secondary)]">{(talent.followers ?? 0).toLocaleString()}</span> followers
          </span>
        </div>

        {/* Actions */}
        <div className="mt-auto pt-5 flex gap-2">
          <button
            onClick={goToProfile}
            className="flex-1 bg-[var(--as-primary)] text-[var(--as-primary-ink)] font-outfit font-semibold text-[14px] py-2.5 rounded-lg hover:bg-[var(--as-primary-hover)] transition-colors"
          >
            View Profile
          </button>
          {!isSelf && talent.owner != null && (
            connStatus === 'ACCEPTED' ? (
              <button
                onClick={(e) => { e.stopPropagation(); router.push(`/messages?with=${talent.owner}&name=${encodeURIComponent(talent.name || '')}`); }}
                className="flex items-center gap-1.5 px-3.5 h-11 border border-[var(--as-accent)]/40 rounded-lg transition-colors text-[var(--as-accent)] bg-[var(--as-accent)]/10 hover:bg-[var(--as-accent)]/20 cursor-pointer font-outfit text-sm font-semibold"
                title="Message"
              >
                <MessageCircle className="w-[18px] h-[18px]" />
                <span className="hidden sm:inline">Message</span>
              </button>
            ) : connStatus === 'PENDING' && isIncoming ? (
              <button
                onClick={(e) => handleAccept(e, rawConn.id)}
                className="flex items-center gap-1.5 px-3.5 h-11 border border-[#1f8a4c]/40 rounded-lg transition-colors text-[#1f8a4c] bg-[#1f8a4c]/10 hover:bg-[#1f8a4c]/20 cursor-pointer font-outfit text-sm font-semibold"
                title="Accept Connection"
              >
                <Check className="w-[18px] h-[18px]" />
                <span className="hidden sm:inline">Accept</span>
              </button>
            ) : connStatus === 'PENDING' && !isIncoming ? (
              <button
                onClick={(e) => handleWithdraw(e, rawConn.id)}
                className="w-11 h-11 flex items-center justify-center border border-[rgb(var(--as-fg-rgb)/0.12)] text-[var(--as-text-secondary)] hover:bg-[rgb(var(--as-fg-rgb)/0.05)] rounded-lg transition-colors cursor-pointer"
                title="Withdraw Request"
              >
                <UserMinus className="w-[18px] h-[18px]" />
              </button>
            ) : (
              <button
                onClick={(e) => handleConnect(e, talent.owner)}
                className="w-11 h-11 flex items-center justify-center border border-[rgb(var(--as-fg-rgb)/0.12)] text-[var(--as-text)] hover:border-[var(--as-accent)] hover:text-[var(--as-accent)] hover:bg-[var(--as-accent)]/5 rounded-lg transition-colors cursor-pointer"
                title="Connect"
              >
                <UserPlus className="w-[18px] h-[18px]" />
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
