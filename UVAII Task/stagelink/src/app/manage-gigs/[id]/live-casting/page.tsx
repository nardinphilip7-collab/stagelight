"use client";

import { useEffect, useState, use, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiClient } from "@/lib/api";
import { getUser } from "@/lib/auth";
import {
  ArrowLeft, Video, VideoOff, Mic, MicOff, Send, Star, X,
  Users, Radio, Tv, Award, CheckCircle2, Loader2, UserCheck, UserX, PlusCircle
} from "lucide-react";
import Link from "next/link";

// ── Types ──
interface CastingSession {
  id: number;
  opportunity: string;
  opportunity_title: string;
  is_active: boolean;
  current_performer: string | null;
  current_performer_name: string;
  current_performer_avatar: string;
  updated_at: string;
}

interface QueueEntry {
  id: number;
  talent: string;
  talent_name: string;
  talent_avatar: string;
  talent_category: string;
  joined_at: string;
}

interface ChatMessage {
  id: number;
  user_name: string;
  text: string;
  created_at: string;
}

const T = {
  bg:         "var(--as-bg)",
  glass:      "var(--as-glass)",
  border:     "rgba(77, 71, 50, 0.3)",
  gold:       "var(--as-accent)",
  onGold:     "#3a3000",
  goldFill:   "#ffd700",
  onGoldFill: "#705e00",
  red:        "#e10111",
  primary:    "var(--as-text)",
  text:       "var(--as-text)",
  muted:      "var(--as-text-secondary)",
  mutedDim:   "var(--as-text-muted)",
  surface:    "var(--as-surface-2)",
  surfaceLow: "var(--as-surface-deep)",
  syne:       "var(--font-display, 'Syne', sans-serif)",
  outfit:     "var(--font-outfit, 'Outfit', sans-serif)",
};

const glassStyle = {
  background:          T.glass,
  backdropFilter:      "blur(20px)",
  WebkitBackdropFilter:"blur(20px)",
  border:              `1px solid ${T.border}`,
} as const;

export default function LiveCastingPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const currentUser = getUser();

  // Casting state
  const [session, setSession] = useState<CastingSession | null>(null);
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [chatLog, setChatLog] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [userTalentId, setUserTalentId] = useState<string | null>(null);

  // Broadcaster & WebRTC states
  const [isBroadcasting, setIsBroadcasting] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  
  // Video streams refs
  const directorVideoRef = useRef<HTMLVideoElement>(null);
  const performerVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<any>(null);
  const directorCallRef = useRef<any>(null);
  const performerCallRef = useRef<any>(null);

  // Review states (Hirer only)
  const [rating, setRating] = useState<number | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Chat inputs
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  const isHirer = currentUser?.role === "HIRER" || currentUser?.role === "AGENCY";

  // 1. Initialize data & check role / talent profile
  useEffect(() => {
    if (!currentUser) { router.replace("/login"); return; }
    
    // If Candidate, fetch their talent profile to get talent_id
    if (!isHirer) {
      apiClient.get<any>("/profile/")
        .then(profile => {
          if (profile?.id) {
            setUserTalentId(profile.id);
          }
        })
        .catch(console.error);
    }

    // Load casting session status
    apiClient.get<CastingSession>(`/opportunities/${id}/casting/`)
      .then(setSession)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id, router]);

  // 2. Poll session, queue, and chat state
  useEffect(() => {
    let active = true;

    const poll = async () => {
      try {
        const [sessData, queueData, chatData] = await Promise.all([
          apiClient.get<CastingSession>(`/opportunities/${id}/casting/`),
          apiClient.get<QueueEntry[]>(`/opportunities/${id}/casting/queue/`),
          apiClient.get<ChatMessage[]>(`/opportunities/${id}/casting/chat/`),
        ]);
        if (!active) return;
        setSession(sessData);
        setQueue(queueData);
        setChatLog(chatData);
      } catch (e) {
        console.error("Failed to poll casting session data", e);
      }
    };

    poll();
    const interval = setInterval(poll, 3000);
    return () => { active = false; clearInterval(interval); };
  }, [id]);

  // --- WebRTC Helpers ---
  const stopStream = (streamRef: React.MutableRefObject<MediaStream | null>, videoElement: HTMLVideoElement | null) => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoElement) {
      videoElement.srcObject = null;
    }
  };

  const subscribeToFeed = (peer: any, targetPeerId: string, videoElement: HTMLVideoElement | null, callRef: React.MutableRefObject<any>) => {
    if (!peer || peer.destroyed || !videoElement) return;

    if (callRef.current) {
      try {
        callRef.current.close();
      } catch (e) {}
      callRef.current = null;
    }

    let dummyStream: MediaStream;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1; canvas.height = 1;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "black";
        ctx.fillRect(0, 0, 1, 1);
      }
      dummyStream = canvas.captureStream(1);
    } catch (e) {
      dummyStream = new MediaStream();
    }

    try {
      const call = peer.call(targetPeerId, dummyStream);
      callRef.current = call;

      call.on("stream", (remoteStream: MediaStream) => {
        if (videoElement.srcObject !== remoteStream) {
          videoElement.srcObject = remoteStream;
        }
      });

      call.on("close", () => {
        if (videoElement.srcObject) {
          videoElement.srcObject = null;
        }
      });

      call.on("error", (err: any) => {
        console.error(`Call error for ${targetPeerId}:`, err);
        if (videoElement.srcObject) {
          videoElement.srcObject = null;
        }
      });
    } catch (err) {
      console.error(`Failed to call ${targetPeerId}:`, err);
    }
  };

  // 3. WebRTC / PeerJS signaling integration
  useEffect(() => {
    if (!session?.is_active) {
      stopStream(localStreamRef, isHirer ? directorVideoRef.current : performerVideoRef.current);
      if (peerRef.current) {
        peerRef.current.destroy();
        peerRef.current = null;
      }
      if (directorVideoRef.current) directorVideoRef.current.srcObject = null;
      if (performerVideoRef.current) performerVideoRef.current.srcObject = null;
      return;
    }

    let active = true;
    let peer: any = null;
    let checkInterval: any = null;

    const initializeMediaAndPeer = async () => {
      const needsLocalStream = isHirer 
        ? isBroadcasting 
        : (session.current_performer === userTalentId);

      if (needsLocalStream) {
        if (!localStreamRef.current) {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            if (!active) {
              stream.getTracks().forEach(t => t.stop());
              return;
            }
            localStreamRef.current = stream;
            
            // Assign to appropriate local video element
            if (isHirer && directorVideoRef.current) {
              directorVideoRef.current.srcObject = stream;
            } else if (!isHirer && performerVideoRef.current) {
              performerVideoRef.current.srcObject = stream;
            }
          } catch (err) {
            console.error("Failed to acquire local media stream:", err);
          }
        }
      } else {
        stopStream(localStreamRef, isHirer ? directorVideoRef.current : performerVideoRef.current);
      }

      if (!active) return;
      const { default: Peer } = await import("peerjs");
      if (!active) return;

      const peerId = isHirer 
        ? `stagelink-casting-hirer-${id}` 
        : (session.current_performer === userTalentId ? `stagelink-casting-performer-${id}` : undefined);

      peer = peerId ? new Peer(peerId) : new Peer();
      peerRef.current = peer;

      peer.on("call", (call: any) => {
        call.answer(localStreamRef.current || undefined);
      });

      peer.on("error", (err: any) => {
        if (err.type === "peer-unavailable") {
          console.warn("Target peer is not online yet, retrying shortly...");
        } else {
          console.error("PeerJS error:", err);
        }
      });

      const checkAndCall = () => {
        if (!active || !peer || peer.destroyed || !peer.open) return;

        if (isHirer) {
          if (session.current_performer) {
            const hasStream = performerVideoRef.current?.srcObject && (performerVideoRef.current.srcObject as MediaStream).active;
            if (!hasStream) {
              subscribeToFeed(peer, `stagelink-casting-performer-${id}`, performerVideoRef.current, performerCallRef);
            }
          } else {
            if (performerCallRef.current) {
              performerCallRef.current.close();
              performerCallRef.current = null;
            }
            if (performerVideoRef.current) performerVideoRef.current.srcObject = null;
          }
        } else if (session.current_performer === userTalentId) {
          const hasStream = directorVideoRef.current?.srcObject && (directorVideoRef.current.srcObject as MediaStream).active;
          if (!hasStream) {
            subscribeToFeed(peer, `stagelink-casting-hirer-${id}`, directorVideoRef.current, directorCallRef);
          }
        } else {
          const hasDirector = directorVideoRef.current?.srcObject && (directorVideoRef.current.srcObject as MediaStream).active;
          if (!hasDirector) {
            subscribeToFeed(peer, `stagelink-casting-hirer-${id}`, directorVideoRef.current, directorCallRef);
          }

          if (session.current_performer) {
            const hasPerformer = performerVideoRef.current?.srcObject && (performerVideoRef.current.srcObject as MediaStream).active;
            if (!hasPerformer) {
              subscribeToFeed(peer, `stagelink-casting-performer-${id}`, performerVideoRef.current, performerCallRef);
            }
          } else {
            if (performerCallRef.current) {
              performerCallRef.current.close();
              performerCallRef.current = null;
            }
            if (performerVideoRef.current) performerVideoRef.current.srcObject = null;
          }
        }
      };

      if (peer.open) {
        checkAndCall();
      } else {
        peer.once("open", checkAndCall);
      }

      checkInterval = setInterval(checkAndCall, 4000);
    };

    initializeMediaAndPeer();

    return () => {
      active = false;
      if (checkInterval) clearInterval(checkInterval);
      if (peer) {
        peer.destroy();
      }
      if (directorCallRef.current) {
        directorCallRef.current.close();
        directorCallRef.current = null;
      }
      if (performerCallRef.current) {
        performerCallRef.current.close();
        performerCallRef.current = null;
      }
    };
  }, [session?.is_active, session?.current_performer, isBroadcasting, userTalentId]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatLog]);

  // --- Handlers ---
  const handleStartSession = async () => {
    try {
      const res = await apiClient.post<CastingSession>(`/opportunities/${id}/casting/`, {});
      setSession(res);
      setIsBroadcasting(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleEndSession = async () => {
    if (!confirm("Are you sure you want to end this live casting session?")) return;
    try {
      const res = await apiClient.delete<CastingSession>(`/opportunities/${id}/casting/`);
      setSession(res);
      setIsBroadcasting(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleJoinQueue = async () => {
    try {
      await apiClient.post(`/opportunities/${id}/casting/queue/`, { action: "join" });
      const q = await apiClient.get<QueueEntry[]>(`/opportunities/${id}/casting/queue/`);
      setQueue(q);
    } catch (e) {
      console.error(e);
    }
  };

  const handleLeaveQueue = async () => {
    try {
      await apiClient.post(`/opportunities/${id}/casting/queue/`, { action: "leave" });
      const q = await apiClient.get<QueueEntry[]>(`/opportunities/${id}/casting/queue/`);
      setQueue(q);
    } catch (e) {
      console.error(e);
    }
  };

  const handleBringToStage = async (talentId: string) => {
    try {
      await apiClient.post(`/opportunities/${id}/casting/bring-to-stage/`, { talent_id: talentId });
      // Reset review form for new performer
      setRating(null);
      setReviewNotes("");
      setReviewSuccess(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveFromStage = async () => {
    try {
      await apiClient.post(`/opportunities/${id}/casting/remove-from-stage/`, {});
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    try {
      const res = await apiClient.post<ChatMessage>(`/opportunities/${id}/casting/chat/`, { text: chatInput });
      setChatLog(prev => [...prev, res]);
      setChatInput("");
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubmitReview = async (stage: string) => {
    if (!session?.current_performer) return;
    setReviewSubmitting(true);
    setReviewSuccess(false);
    try {
      await apiClient.post(`/opportunities/${id}/casting/submit-review/`, {
        talent_id: session.current_performer,
        rating: rating,
        notes: reviewNotes,
        stage: stage
      });
      setReviewSuccess(true);
    } catch (e) {
      console.error(e);
    } finally {
      setReviewSubmitting(false);
    }
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(t => t.enabled = !micOn);
      setMicOn(!micOn);
    }
  };

  const toggleCam = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(t => t.enabled = !camOn);
      setCamOn(!camOn);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{ backgroundColor: T.bg }}>
        <div style={{ textAlign: "center" }}>
          <Loader2 className="w-10 h-10 animate-spin text-[var(--as-accent)] mx-auto mb-4" />
          <p style={{ color: T.mutedDim, fontFamily: T.outfit, fontSize: "14px" }}>Loading Casting Session...</p>
        </div>
      </div>
    );
  }

  const myQueueEntry = queue.find(entry => entry.talent === userTalentId);
  const myQueueIdx = queue.findIndex(entry => entry.talent === userTalentId);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: T.bg, color: T.text, fontFamily: T.outfit, paddingBottom: "48px" }}>
      {/* Top Navigation */}
      <div style={{ display: "flex", alignItems: "center", gap: "16px", padding: "20px 24px", borderBottom: `1px solid ${T.border}` }}>
        <Link href={`/manage-gigs/${id}`} style={{ color: T.muted, textDecoration: "none" }}>
          <button style={{ background: "none", border: "none", color: T.muted, cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", fontSize: "14px" }}>
            <ArrowLeft className="w-4 h-4" /> Back to Gig
          </button>
        </Link>
        <div style={{ width: "2px", height: "20px", backgroundColor: T.border }} />
        <h1 style={{ fontFamily: T.syne, fontSize: "20px", fontWeight: "700", margin: 0 }}>
          {session?.opportunity_title} — Live Casting Room
        </h1>
        {session?.is_active && (
          <span style={{ display: "flex", alignItems: "center", gap: "5px", background: "rgba(225,1,17,0.15)", color: T.red, border: "1px solid rgba(225,1,17,0.3)", padding: "3px 10px", borderRadius: "9999px", fontSize: "10px", fontWeight: "700", letterSpacing: "0.08em", marginLeft: "12px" }}>
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: T.red, display: "inline-block" }} />
            LIVE CASTING ACTIVE
          </span>
        )}
      </div>

      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "24px", display: "grid", gridTemplateColumns: "1fr 340px", gap: "24px" }} className="casting-layout">
        
        {/* Main section: video panels & reviews */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          
          {!session?.is_active ? (
            // Inactive Showcase screen
            <div style={{ ...glassStyle, borderRadius: "20px", padding: "64px 32px", textAlign: "center" }}>
              <Radio className="w-16 h-16 text-[var(--as-accent)]/20 mx-auto mb-6" style={{ strokeWidth: 1.5 }} />
              <h2 style={{ fontFamily: T.syne, fontSize: "24px", fontWeight: "700", marginBottom: "12px" }}>
                Casting Room is Offline
              </h2>
              <p style={{ color: T.muted, fontSize: "14px", maxWidth: "480px", margin: "0 auto 32px" }}>
                {isHirer 
                  ? "As the casting director, start the session to invite candidates, initiate your video feed, and begin reviewing applicants live."
                  : "Wait for the casting director to activate the live session to begin the casting call."}
              </p>
              {isHirer && (
                <button onClick={handleStartSession} style={{ padding: "12px 36px", borderRadius: "30px", background: T.goldFill, color: T.onGoldFill, border: "none", fontSize: "14px", fontWeight: "700", cursor: "pointer", letterSpacing: "0.05em" }}>
                  START CASTING SESSION
                </button>
              )}
            </div>
          ) : (
            // Active Casting Room Screen
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }} className="video-grid">
                
                {/* Panel 1: Director / Hirer feed */}
                <div style={{ ...glassStyle, borderRadius: "16px", overflow: "hidden", position: "relative", aspectRatio: "16/9", background: "#000" }}>
                  <video 
                    ref={directorVideoRef} 
                    autoPlay 
                    playsInline 
                    muted={isHirer} 
                    style={{ width: "100%", height: "100%", objectFit: "cover" }} 
                  />
                  <div style={{ position: "absolute", bottom: "16px", left: "16px", background: "rgba(0,0,0,0.6)", padding: "4px 10px", borderRadius: "6px", fontSize: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
                    <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                    <span>Casting Director</span>
                  </div>
                  {isHirer && (
                    <div style={{ position: "absolute", top: "16px", right: "16px", display: "flex", gap: "8px" }}>
                      <button onClick={toggleMic} style={{ width: "36px", height: "36px", borderRadius: "50%", background: micOn ? "rgba(0,0,0,0.6)" : T.red, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {micOn ? <Mic className="w-4 h-4 text-white" /> : <MicOff className="w-4 h-4 text-white" />}
                      </button>
                      <button onClick={toggleCam} style={{ width: "36px", height: "36px", borderRadius: "50%", background: camOn ? "rgba(0,0,0,0.6)" : T.red, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {camOn ? <Video className="w-4 h-4 text-white" /> : <VideoOff className="w-4 h-4 text-white" />}
                      </button>
                    </div>
                  )}
                </div>

                {/* Panel 2: Performer feed */}
                <div style={{ ...glassStyle, borderRadius: "16px", overflow: "hidden", position: "relative", aspectRatio: "16/9", background: "#000" }}>
                  {session.current_performer ? (
                    <>
                      <video 
                        ref={performerVideoRef} 
                        autoPlay 
                        playsInline 
                        muted={session.current_performer === userTalentId} 
                        style={{ width: "100%", height: "100%", objectFit: "cover" }} 
                      />
                      <div style={{ position: "absolute", bottom: "16px", left: "16px", background: "rgba(0,0,0,0.6)", padding: "4px 10px", borderRadius: "6px", fontSize: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
                        <Tv className="w-3.5 h-3.5 text-[var(--as-accent)]" />
                        <span>On Stage: {session.current_performer_name}</span>
                      </div>
                      {isHirer && (
                        <button onClick={handleRemoveFromStage} style={{ position: "absolute", top: "16px", right: "16px", padding: "6px 12px", borderRadius: "6px", backgroundColor: T.red, border: "none", color: "white", fontSize: "12px", cursor: "pointer", fontWeight: "600" }}>
                          Remove Performer
                        </button>
                      )}
                    </>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%" }}>
                      <Radio className="w-10 h-10 text-[var(--as-text-muted)] opacity-35 mb-2" />
                      <p style={{ color: T.mutedDim, fontSize: "13px" }}>Stage is empty. Waiting for performer.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Review Section (Hirer only) */}
              {isHirer && session.current_performer && (
                <div style={{ ...glassStyle, borderRadius: "16px", padding: "20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
                    <Award className="w-5 h-5 text-[var(--as-accent)]" />
                    <h3 style={{ fontSize: "16px", fontWeight: "600", margin: 0 }}>
                      Rate & Review Performance: {session.current_performer_name}
                    </h3>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }} className="review-grid">
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: "600", color: T.mutedDim, display: "block", marginBottom: "8px" }}>Star Rating</label>
                      <div style={{ display: "flex", gap: "6px", marginBottom: "16px" }}>
                        {[1, 2, 3, 4, 5].map(star => (
                          <button key={star} onClick={() => setRating(star)} style={{ background: "none", border: "none", cursor: "pointer", padding: "2px" }}>
                            <Star className="w-6 h-6" fill={(rating ?? 0) >= star ? "#F59E0B" : "none"} style={{ color: (rating ?? 0) >= star ? "#F59E0B" : T.muted }} />
                          </button>
                        ))}
                      </div>

                      <label style={{ fontSize: "12px", fontWeight: "600", color: T.mutedDim, display: "block", marginBottom: "8px" }}>Evaluation Notes</label>
                      <textarea value={reviewNotes} onChange={e => setReviewNotes(e.target.value)} rows={3} placeholder="Type notes regarding acting sides, choreography, energy, vocals..." style={{ width: "100%", padding: "10px 12px", borderRadius: "10px", border: `1px solid ${T.border}`, backgroundColor: T.surface, color: T.text, fontSize: "13px", resize: "none", outline: "none" }} />
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                      <div>
                        <label style={{ fontSize: "12px", fontWeight: "600", color: T.mutedDim, display: "block", marginBottom: "8px" }}>Casting Action</label>
                        <p style={{ fontSize: "12px", color: T.muted, marginBottom: "12px" }}>Select a pipeline stage to finalize evaluation:</p>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button onClick={() => handleSubmitReview("Shortlisted")} disabled={reviewSubmitting} style={{ flex: 1, padding: "10px", borderRadius: "10px", backgroundColor: "#2563EB", color: "white", border: "none", cursor: "pointer", fontWeight: "600", fontSize: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                            <UserCheck className="w-4 h-4" /> Shortlist
                          </button>
                          <button onClick={() => handleSubmitReview("Callback")} disabled={reviewSubmitting} style={{ flex: 1, padding: "10px", borderRadius: "10px", backgroundColor: "#C2410C", color: "white", border: "none", cursor: "pointer", fontWeight: "600", fontSize: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                            <PlusCircle className="w-4 h-4" /> Call Back
                          </button>
                        </div>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button onClick={() => handleSubmitReview("Approved")} disabled={reviewSubmitting} style={{ flex: 1, padding: "10px", borderRadius: "10px", backgroundColor: "#047857", color: "white", border: "none", cursor: "pointer", fontWeight: "600", fontSize: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                            <CheckCircle2 className="w-4 h-4" /> Select Talent
                          </button>
                          <button onClick={() => handleSubmitReview("Rejected")} disabled={reviewSubmitting} style={{ flex: 1, padding: "10px", borderRadius: "10px", backgroundColor: "#B91C1C", color: "white", border: "none", cursor: "pointer", fontWeight: "600", fontSize: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
                            <UserX className="w-4 h-4" /> Pass / Reject
                          </button>
                        </div>
                      </div>

                      {reviewSuccess && (
                        <p style={{ color: "#34D399", fontSize: "12px", fontWeight: "600", margin: "8px 0 0" }}>Review Saved Successfully!</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* End session control */}
              {isHirer && (
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button onClick={handleEndSession} style={{ padding: "8px 20px", borderRadius: "6px", backgroundColor: T.red, border: "none", color: "white", fontSize: "12px", cursor: "pointer", fontWeight: "600" }}>
                    END CASTING SESSION
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right section: Queue & Chat panels */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          
          {/* Casting queue */}
          {session?.is_active && (
            <div style={{ ...glassStyle, borderRadius: "16px", padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <h3 style={{ fontSize: "14px", fontWeight: "700", margin: 0, display: "flex", alignItems: "center", gap: "6px" }}>
                  <Users className="w-4 h-4 text-[var(--as-accent)]" /> Performance Queue
                </h3>
                <span style={{ fontSize: "11px", backgroundColor: "rgb(var(--as-fg-rgb)/0.08)", padding: "2px 8px", borderRadius: "9999px" }}>
                  {queue.length} waiting
                </span>
              </div>

              {/* Candidates action button */}
              {!isHirer && userTalentId && (
                myQueueEntry ? (
                  <button onClick={handleLeaveQueue} style={{ width: "100%", padding: "10px", borderRadius: "10px", backgroundColor: T.red, border: "none", color: "white", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>
                    Leave Queue (Pos: #{myQueueIdx + 1})
                  </button>
                ) : (
                  <button onClick={handleJoinQueue} style={{ width: "100%", padding: "10px", borderRadius: "10px", backgroundColor: T.goldFill, color: T.onGoldFill, border: "none", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>
                    Request to Perform / Join Queue
                  </button>
                )
              )}

              {/* Queue entries */}
              <div style={{ maxHeight: "200px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
                {queue.length === 0 ? (
                  <p style={{ color: T.mutedDim, fontSize: "12px", textAlign: "center", margin: "10px 0" }}>Queue is empty.</p>
                ) : (
                  queue.map((entry, idx) => (
                    <div key={entry.id} style={{ display: "flex", alignItems: "center", gap: "10px", backgroundColor: "rgb(var(--as-fg-rgb)/0.03)", padding: "8px", borderRadius: "10px", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                        <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: `linear-gradient(135deg, ${T.gold} 0%, #8a6a00 100%)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: "600", color: T.onGold, flexShrink: 0 }}>
                          {entry.talent_name.slice(0,2).toUpperCase()}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontSize: "12px", fontWeight: "600", margin: 0, textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                            {entry.talent_name}
                          </p>
                          <p style={{ fontSize: "10px", color: T.mutedDim, margin: 0 }}>{entry.talent_category}</p>
                        </div>
                      </div>
                      
                      {isHirer && (
                        <button onClick={() => handleBringToStage(entry.talent)} style={{ padding: "4px 8px", borderRadius: "6px", backgroundColor: T.goldFill, color: T.onGoldFill, border: "none", fontSize: "10px", fontWeight: "700", cursor: "pointer" }}>
                          Bring to Stage
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Live chat */}
          <div style={{ ...glassStyle, borderRadius: "16px", display: "flex", flexDirection: "column", height: "400px", overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 style={{ fontSize: "13px", fontWeight: "700", margin: 0 }}>Live Chat</h3>
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: "14px", display: "flex", flexDirection: "column", gap: "12px" }}>
              {chatLog.length === 0 ? (
                <p style={{ color: T.mutedDim, fontSize: "12px", textAlign: "center", margin: "auto 0" }}>No messages yet. Say hello 👋</p>
              ) : (
                chatLog.map(msg => (
                  <div key={msg.id} style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "11px", fontWeight: "600", color: T.muted }}>{msg.user_name}</span>
                    <span style={{ fontSize: "12px", color: T.text, lineHeight: 1.4 }}>{msg.text}</span>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendChat} style={{ padding: "10px", borderTop: `1px solid ${T.border}`, display: "flex", gap: "8px" }}>
              <input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Type a message..." style={{ flex: 1, padding: "8px 12px", borderRadius: "8px", border: `1px solid ${T.border}`, backgroundColor: T.surfaceLow, color: T.text, fontSize: "12px", outline: "none" }} />
              <button type="submit" disabled={!chatInput.trim()} style={{ background: "none", border: "none", color: chatInput.trim() ? T.gold : T.mutedDim, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

        </div>

      </div>

      <style jsx>{`
        @media (max-width: 900px) {
          .casting-layout {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 600px) {
          .video-grid {
            grid-template-columns: 1fr !important;
          }
          .review-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
