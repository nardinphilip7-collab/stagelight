"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api";
import { getUser } from "@/lib/auth";
import Link from "next/link";
import {
  Heart, MessageCircle, Bookmark, Share2,
  Play, Volume2, VolumeX, Home, Film, Radio, MessageSquare,
  CheckCircle2, Star, MapPin, ChevronUp, ChevronDown,
} from "lucide-react";
import { CommentsPanel } from "@/components/artstage/reels/CommentsPanel";

interface Talent {
  id: string;
  name: string;
  category: string;
  avatar: string;
  verified: boolean;
  location: string;
  followers: number;
  rating: number;
  bio: string;
  reel_url: string | null;
  skills: string[];
  owner?: number;
}

interface Reel {
  id: string;
  talent_id: string;
  talent_name: string;
  talent_avatar: string;
  talent_verified: boolean;
  video_url: string;
  thumbnail_url: string;
  description: string;
  likes: number;
  comments: number;
  shares: number;
  has_liked: boolean;
  created_at: string;
  music: string;
}

const CATEGORIES = ["Actors", "Dancers", "Musicians", "Writers", "Directors"];

const REEL_STYLES = (
  <style dangerouslySetInnerHTML={{__html: `
    @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Hanken+Grotesk:wght@400;500;600;700&display=swap');
    .reels-display { font-family: 'Syne', sans-serif; }
    .reels-body { font-family: 'Hanken Grotesk', sans-serif; }
    .reels-spotlight { position: relative; display: inline-block; }
    .reels-spotlight::after {
      content: ''; position: absolute; bottom: 6px; left: 0; width: 100%; height: 10px;
      background-color: #ffd700; z-index: -1; opacity: 0.8;
    }
    .video-container { aspect-ratio: 9/16; box-shadow: 0px 24px 48px rgba(0,0,0,0.06); }
    .custom-scrollbar::-webkit-scrollbar { width: 4px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #edeeef; border-radius: 10px; }
  `}} />
);

// Play a video only if it actually has a usable source; ignore the expected
// AbortError / NotSupportedError (empty or unsupported src) so they don't spam the console.
function safePlay(video: HTMLVideoElement | null) {
  if (!video) return;
  if (!video.currentSrc && !video.getAttribute("src")) return;
  video.play().catch(e => {
    if (e?.name !== "AbortError" && e?.name !== "NotSupportedError") console.error("Video play failed", e);
  });
}

export default function ReelsPage() {
  const router = useRouter();

  const [reels, setReels] = useState<Reel[]>([]);
  const [trendingTalents, setTrendingTalents] = useState<Talent[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [likedReels, setLikedReels] = useState<Set<string>>(new Set());
  const [savedReels, setSavedReels] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState("Actors");

  const videoRef = useRef<HTMLVideoElement>(null);
  const lastTapRef = useRef<number>(0);

  const [fetchError, setFetchError] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [doubleTapLike, setDoubleTapLike] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!getUser()) { router.replace("/login"); return; }
    const fetchData = async () => {
      try {
        const [reelsRes, talentsRes] = await Promise.allSettled([
          apiClient.get<Reel[]>("/reels/"),
          apiClient.get<Talent[]>("/talents/"),
        ]);
        if (reelsRes.status === "fulfilled" && Array.isArray(reelsRes.value) && reelsRes.value.length > 0) {
          setReels(reelsRes.value);
          setLikedReels(new Set(reelsRes.value.filter(r => r.has_liked).map(r => String(r.id))));
        } else if (reelsRes.status === "rejected") {
          setFetchError(true);
        }
        if (talentsRes.status === "fulfilled") {
          setTrendingTalents(Array.isArray(talentsRes.value) ? talentsRes.value : []);
        }
      } catch (error) {
        console.error("Failed to fetch data:", error);
        setFetchError(true);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Poll for like/comment counts every 1 second
    const interval = setInterval(async () => {
      try {
        const reelsRes = await apiClient.get<Reel[]>("/reels/");
        if (Array.isArray(reelsRes)) {
          setReels(prev => prev.map(r => {
            const updated = reelsRes.find(ur => ur.id === r.id);
            return updated ? { ...r, likes: updated.likes, comments: updated.comments } : r;
          }));
        }
      } catch { /* ignore */ }
    }, 1000);

    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Autoplay the active reel whenever it changes
  useEffect(() => {
    const v = videoRef.current;
    if (v) { safePlay(v); setIsPlaying(true); }
  }, [activeReelIndex, reels]);

  const goPrev = () => setActiveReelIndex(i => Math.max(0, i - 1));
  const goNext = () => setActiveReelIndex(i => Math.min(reels.length - 1, i + 1));

  const togglePlayPause = () => {
    const v = videoRef.current;
    if (!v) return;
    if (isPlaying) { v.pause(); setIsPlaying(false); }
    else { safePlay(v); setIsPlaying(true); }
  };

  const handleLike = async (reelId: string) => {
    const wasLiked = likedReels.has(reelId);
    setLikedReels(prev => {
      const newSet = new Set(prev);
      if (newSet.has(reelId)) {
        newSet.delete(reelId);
        setReels(prev2 => prev2.map(r => r.id === reelId ? { ...r, likes: Math.max(0, r.likes - 1), has_liked: false } : r));
      } else {
        newSet.add(reelId);
        setReels(prev2 => prev2.map(r => r.id === reelId ? { ...r, likes: r.likes + 1, has_liked: true } : r));
      }
      return newSet;
    });
    try {
      await apiClient.post(`/reels/${reelId}/like/`, { action: wasLiked ? "unlike" : "like" });
    } catch { /* silently fail for demo reels */ }
  };

  const handleSave = (reelId: string) => {
    setSavedReels(prev => {
      const newSet = new Set(prev);
      if (newSet.has(reelId)) newSet.delete(reelId);
      else {
        newSet.add(reelId);
        setToast("Saved to your collection!");
        setTimeout(() => setToast(null), 2000);
      }
      return newSet;
    });
  };

  const handleShare = async (reelId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const url = `${window.location.origin}/reels?id=${reelId}`;
      if (navigator.share) await navigator.share({ title: "StageLink Reel", url });
      else await navigator.clipboard.writeText(url);
      setToast("Shared successfully!");
      setTimeout(() => setToast(null), 2000);
    } catch { /* share cancelled */ }
  };

  const formatNumber = (num?: number) => {
    if (num === undefined || num === null) return "0";
    if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
    if (num >= 1000) return (num / 1000).toFixed(1) + "K";
    return num.toString();
  };

  if (loading) {
    return (
      <>
        {REEL_STYLES}
        <div className="reels-body flex items-center justify-center min-h-[calc(100vh-56px)] bg-[#f8f9fa]">
          <div className="text-center">
            <div className="w-12 h-12 rounded-xl bg-[#ffd700] mx-auto mb-4 animate-pulse" />
            <p className="text-[#5f5e5e] font-medium">Loading Reels...</p>
          </div>
        </div>
      </>
    );
  }

  if (fetchError || reels.length === 0) {
    return (
      <>
        {REEL_STYLES}
        <div className="reels-body flex items-center justify-center min-h-[calc(100vh-56px)] bg-[#f8f9fa]">
          <div className="text-center px-8 max-w-sm">
            <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center bg-[#ffd700]/10 border border-[#ffd700]/30">
              <Play className="w-8 h-8 text-[#705d00]" />
            </div>
            <h3 className="reels-display font-bold text-lg mb-2 text-[#191c1d]">
              {fetchError ? "Could not load reels" : "No reels yet"}
            </h3>
            <p className="text-sm mb-5 text-[#5f5e5e]">
              {fetchError ? "Check your connection and try again." : "Be the first to share a reel with the community."}
            </p>
            {fetchError ? (
              <button onClick={() => { setFetchError(false); setLoading(true); router.refresh(); }}
                className="px-5 py-2 rounded text-sm font-semibold text-[#705e00] bg-[#ffd700]">Retry</button>
            ) : (
              <Link href="/reels/upload" className="px-5 py-2 rounded text-sm font-semibold text-[#705e00] bg-[#ffd700] inline-block">Upload Reel</Link>
            )}
          </div>
        </div>
      </>
    );
  }

  const reel = reels[activeReelIndex];
  const sidebarLinks = [
    { name: "Home", href: "/explore", icon: Home, active: false },
    { name: "Reels", href: "/reels", icon: Film, active: true },
    { name: "Lives", href: "/lives", icon: Radio, active: false },
    { name: "Messages", href: "/messages", icon: MessageSquare, active: false },
  ];

  return (
    <>
      {REEL_STYLES}
      <div className="reels-body bg-[#f8f9fa] text-[#191c1d] min-h-[calc(100vh-56px)]">
        <main className="max-w-[1440px] mx-auto px-5 md:px-16 py-8 flex flex-col lg:flex-row gap-6">

          {/* ── Left sidebar ── */}
          <aside className="hidden lg:flex flex-col gap-2 p-6 border-r border-[#edeeef] w-64 shrink-0 bg-white h-fit sticky top-24 rounded-xl shadow-[0px_2px_4px_rgba(0,0,0,0.02),0px_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex flex-col gap-2 mb-8">
              <div className="w-12 h-12 bg-[#ffd700] rounded-lg flex items-center justify-center mb-2 shadow-sm">
                <Film className="w-6 h-6 text-[#705e00]" />
              </div>
              <h2 className="reels-display text-[24px] leading-[32px] font-bold text-[#705d00]">Studio Workspace</h2>
              <p className="text-[12px] text-[#5f5e5e]">Production Mode</p>
            </div>
            <nav className="flex flex-col gap-2">
              {sidebarLinks.map(l => (
                <Link key={l.name} href={l.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    l.active ? "text-[#705d00] font-bold bg-[#e2dfde]" : "text-[#5f5e5e] hover:bg-[#f3f4f5]"
                  }`}>
                  <l.icon className="w-5 h-5" />
                  <span className="text-[14px] font-semibold">{l.name}</span>
                </Link>
              ))}
            </nav>
            <Link href="/reels/upload"
              className="mt-8 bg-[#ffd700] text-[#705e00] py-3 px-6 rounded text-[14px] font-bold uppercase tracking-wider text-center hover:brightness-95 transition-all active:scale-95">
              New Project
            </Link>
          </aside>

          {/* ── Center video feed ── */}
          <section className="flex-grow flex flex-col items-center min-w-0">
            <div className="w-full mb-8 text-center md:text-left">
              <h1 className="reels-display text-[32px] leading-[40px] md:text-[64px] md:leading-[72px] font-extrabold text-[#191c1d] mb-2">
                <span className="reels-spotlight">Trending</span> Talent
              </h1>
              <p className="text-[#5f5e5e] text-[18px] leading-[28px]">Discover the next breakout performance from our global stage.</p>
            </div>

            <div className="relative w-full max-w-[450px] group">
              <div
                className="video-container relative rounded-xl overflow-hidden bg-[#e1e3e4]"
                onClick={(e) => {
                  const now = Date.now();
                  if (now - lastTapRef.current < 300) {
                    handleLike(reel.id);
                    const rect = e.currentTarget.getBoundingClientRect();
                    setDoubleTapLike({ x: e.clientX - rect.left, y: e.clientY - rect.top });
                    setTimeout(() => setDoubleTapLike(null), 1000);
                  } else {
                    togglePlayPause();
                  }
                  lastTapRef.current = now;
                }}
              >
                {/* Double-tap heart */}
                {doubleTapLike && (
                  <div className="absolute pointer-events-none z-50 flex items-center justify-center animate-[ping_1s_ease-out_forwards]"
                    style={{ left: doubleTapLike.x - 40, top: doubleTapLike.y - 40 }}>
                    <Heart className="w-20 h-20 fill-[#ffd700] text-[#ffd700]" />
                  </div>
                )}

                {/* Video */}
                <video
                  ref={videoRef}
                  src={reel.video_url || undefined}
                  poster={reel.thumbnail_url || undefined}
                  loop muted={isMuted} playsInline
                  className="w-full h-full object-cover cursor-pointer"
                  onError={() => {}}
                />

                {/* Play overlay */}
                {!isPlaying && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-20 h-20 bg-black/40 rounded-full flex items-center justify-center backdrop-blur-sm">
                      <Play className="w-10 h-10 text-white fill-white ml-2" />
                    </div>
                  </div>
                )}

                {/* Sound toggle */}
                <div className="absolute top-4 right-4 z-10">
                  <button onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white bg-white/10 backdrop-blur-md border border-white/20">
                    {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </button>
                </div>

                {/* Engagement floating bar */}
                <div className="absolute right-4 bottom-32 z-10 flex flex-col gap-6 items-center">
                  <button onClick={(e) => { e.stopPropagation(); handleLike(reel.id); }} className="flex flex-col items-center gap-1 group/action">
                    <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-lg flex items-center justify-center border border-white/20 group-hover/action:scale-110 transition-transform">
                      <Heart className={`w-6 h-6 ${likedReels.has(reel.id) ? "fill-[#ffd700] text-[#ffd700]" : "text-white"}`} />
                    </div>
                    <span className="text-white text-xs font-medium drop-shadow-md">{formatNumber(reel.likes)}</span>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); setShowComments(true); }} className="flex flex-col items-center gap-1 group/action">
                    <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-lg flex items-center justify-center border border-white/20 group-hover/action:scale-110 transition-transform">
                      <MessageCircle className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-white text-xs font-medium drop-shadow-md">{formatNumber(reel.comments)}</span>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); handleSave(reel.id); }} className="flex flex-col items-center gap-1 group/action">
                    <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-lg flex items-center justify-center border border-white/20 group-hover/action:scale-110 transition-transform">
                      <Bookmark className={`w-6 h-6 ${savedReels.has(reel.id) ? "fill-[#ffd700] text-[#ffd700]" : "text-white"}`} />
                    </div>
                    <span className="text-white text-xs font-medium drop-shadow-md">{formatNumber(reel.shares)}</span>
                  </button>
                </div>

                {/* Bottom info overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-8 text-white pointer-events-none">
                  <div className="mb-4 pointer-events-auto">
                    <Link href={`/profile/${reel.talent_id}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 mb-1 w-fit group/name">
                      <h3 className="reels-display text-[24px] leading-[32px] font-bold group-hover/name:underline text-white">{reel.talent_name}</h3>
                      {reel.talent_verified && <CheckCircle2 className="w-4 h-4 text-[#ffd700]" />}
                    </Link>
                    <p className="text-white/80 text-sm flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" /> @{reel.talent_name.replace(/\s+/g, "").toLowerCase()}
                    </p>
                  </div>
                  <p className="text-white/90 text-sm mb-6 line-clamp-2">{reel.description}</p>
                  <div className="flex items-center gap-4 pointer-events-auto">
                    <Link href={`/profile/${reel.talent_id}`} onClick={(e) => e.stopPropagation()}
                      className="flex-grow bg-[#ffd700] text-[#705e00] py-4 rounded font-bold text-sm uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all shadow-lg flex items-center justify-center gap-2">
                      <Star className="w-5 h-5" /> Cast Me
                    </Link>
                    <button onClick={(e) => handleShare(reel.id, e)}
                      className="w-14 h-14 rounded bg-white/20 backdrop-blur-md flex items-center justify-center hover:bg-white/30 transition-all active:scale-90">
                      <Share2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Navigation arrows */}
              <button onClick={goPrev} disabled={activeReelIndex === 0}
                className="absolute -left-20 top-1/2 -translate-y-1/2 hidden xl:flex w-12 h-12 items-center justify-center rounded-full bg-white shadow-xl text-[#705d00] hover:bg-[#edeeef] transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                <ChevronUp className="w-6 h-6" />
              </button>
              <button onClick={goNext} disabled={activeReelIndex === reels.length - 1}
                className="absolute -right-20 top-1/2 -translate-y-1/2 hidden xl:flex w-12 h-12 items-center justify-center rounded-full bg-white shadow-xl text-[#705d00] hover:bg-[#edeeef] transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                <ChevronDown className="w-6 h-6" />
              </button>
            </div>

            {/* Mobile prev/next (arrows are desktop-only) */}
            <div className="flex xl:hidden items-center gap-4 mt-6">
              <button onClick={goPrev} disabled={activeReelIndex === 0}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-md text-[#705d00] disabled:opacity-30">
                <ChevronUp className="w-6 h-6" />
              </button>
              <span className="text-sm text-[#5f5e5e]">{activeReelIndex + 1} / {reels.length}</span>
              <button onClick={goNext} disabled={activeReelIndex === reels.length - 1}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-md text-[#705d00] disabled:opacity-30">
                <ChevronDown className="w-6 h-6" />
              </button>
            </div>

            <CommentsPanel
              isOpen={showComments}
              onClose={() => setShowComments(false)}
              commentCount={reel.comments || 0}
              reelId={String(reel.id || "")}
              onCommentAdded={() => {
                setReels(prev => prev.map(r => r.id === reel.id ? { ...r, comments: (r.comments || 0) + 1 } : r));
              }}
            />
          </section>

          {/* ── Right discover panel ── */}
          <aside className="w-full lg:w-80 flex flex-col gap-6 shrink-0">
            <div className="bg-white p-8 rounded-xl shadow-[0px_2px_4px_rgba(0,0,0,0.02),0px_1px_2px_rgba(0,0,0,0.03)] h-fit">
              <h3 className="reels-display text-[24px] leading-[32px] font-bold text-[#191c1d] mb-6 border-b border-[#edeeef] pb-4">Discover Talent</h3>
              <div className="flex flex-col gap-6">

                {/* Categories */}
                <div className="space-y-3">
                  <p className="text-[12px] font-medium text-[#5f5e5e] uppercase tracking-widest">Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map(cat => (
                      <button key={cat} onClick={() => setActiveCategory(cat)}
                        className={`px-4 py-2 rounded text-[14px] font-semibold transition-all ${
                          activeCategory === cat ? "bg-[#ffd700] text-[#705e00]" : "bg-[#edeeef] text-[#5f5e5e] hover:bg-[#e2dfde]"
                        }`}>
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rising Stars */}
                <div className="space-y-4">
                  <p className="text-[12px] font-medium text-[#5f5e5e] uppercase tracking-widest">Rising Stars</p>
                  <div className="space-y-4 custom-scrollbar max-h-64 overflow-y-auto pr-2">
                    {trendingTalents.slice(0, 8).map(talent => (
                      <Link key={talent.id} href={`/profile/${talent.id}`} className="flex items-center gap-4 group">
                        <div className="w-12 h-12 rounded bg-[#e1e3e4] overflow-hidden shrink-0 flex items-center justify-center">
                          {talent.avatar
                            ? <img src={talent.avatar} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={talent.name} />
                            : <span className="text-lg font-bold text-[#705d00]">{talent.name[0]}</span>}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-[14px] font-semibold text-[#191c1d] group-hover:text-[#705d00] transition-colors truncate">{talent.name}</h4>
                          <p className="text-[12px] text-[#5f5e5e] truncate">{talent.category}{talent.location ? ` • ${talent.location}` : ""}</p>
                        </div>
                      </Link>
                    ))}
                    {trendingTalents.length === 0 && (
                      <p className="text-xs text-[#5f5e5e] text-center py-6">No talent data available</p>
                    )}
                  </div>
                </div>

                {/* Pro Scout card */}
                <div className="bg-[#705d00] p-6 rounded relative overflow-hidden group">
                  <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700"></div>
                  <h4 className="reels-display text-[24px] leading-[32px] font-bold text-white mb-2 relative z-10">Pro Scout?</h4>
                  <p className="text-white/80 text-[12px] mb-4 relative z-10">Get access to raw footage and contact details.</p>
                  <Link href="/settings" className="block w-full text-center bg-white text-[#705d00] py-2 rounded font-bold text-[14px] hover:bg-[#f8f9fa] transition-colors relative z-10">Upgrade to Pro</Link>
                </div>
              </div>
            </div>
          </aside>
        </main>

        {/* Toast */}
        {toast && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-[#191c1d] text-white px-6 py-3 rounded-full shadow-2xl z-[2000] font-medium text-sm">
            {toast}
          </div>
        )}
      </div>
    </>
  );
}
