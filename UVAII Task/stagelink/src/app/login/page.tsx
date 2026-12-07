"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { login } from "@/lib/auth";
import { apiClient } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'HIRER' || user.role === 'AGENCY') {
        router.push('/dashboard');
        return;
      }
      if (user.role === 'ARTIST') {
        const hasTalent = await apiClient.get<{ id?: string }>('/profile/').then(() => true).catch(() => false);
        if (!hasTalent) {
          router.push('/profile/edit?setup=1');
          return;
        }
      }
      router.push("/explore");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=Hanken+Grotesk:wght@400;500;600&display=swap');

        .login-display { font-family: 'Syne', sans-serif; }
        .login-body { font-family: 'Hanken Grotesk', sans-serif; }

        .gallery-shadow-l1 {
            box-shadow: 0px 2px 4px rgba(0,0,0,0.02), 0px 1px 2px rgba(0,0,0,0.03);
        }
        .login-spotlight-accent {
            height: 4px;
            width: 64px;
            background-color: #ffd700;
            margin-top: 8px;
        }
        /* Preserved: current left-column image + dark-fade gradient */
        .split-screen-image {
            background-image: linear-gradient(to right, rgba(10, 10, 11, 0) 60%, rgba(10, 10, 11, 1) 100%), url('https://lh3.googleusercontent.com/aida-public/AB6AXuCfKbbwF3xaG_Hk900aFHQokCK42ybO9fzDYiqRx_Js9sA7omSqK80geg5NEqPDPidXTkfk2wUgHSBFfJ2RX5RtpCwhVoYfxIUM8HZjBquaWss7fzKXT_AlX-ZxfZRWszZ90qhqoZPZQr0YFFaqNM_6_YqN8NRMrCUZFe0vsOzL3vFcghvNmHiF3zZcYNIHID7HWt3GlzqOQEvKBZvotBvDmq4Ls2graZiy0lGqbsXd7Tkh1LzhJeacuSmxhd5s_n4mCQW0QuEjGYiv');
            background-size: cover;
            background-position: center;
        }
      `}} />

      <div className="login-body bg-[#f8f9fa] text-[#191c1d] min-h-screen flex flex-col overflow-x-hidden">
        {/* TopNavBar */}
        <header className="w-full bg-[#f8f9fa] z-50">
          <div className="flex justify-between items-center w-full px-5 md:px-16 py-2 max-w-[1440px] mx-auto">
            <div className="login-display text-[24px] leading-[32px] font-bold text-[#191c1d] tracking-tighter">StageLight</div>
            <div className="flex gap-6 items-center">
              <Link className="login-body text-[14px] font-semibold tracking-[0.05em] text-[#5f5e5e] hover:text-[#705d00] transition-colors duration-300" href="#">Help Center</Link>
              <Link className="bg-[#ffd700] text-[#705e00] login-body text-[14px] font-semibold tracking-[0.05em] px-6 py-2 rounded-[0.125rem] active:opacity-80 transition-all duration-200" href="/register">Join Now</Link>
            </div>
          </div>
        </header>

        <main className="flex-grow flex flex-col md:flex-row min-h-0">
          {/* Visual Column (preserved current image + gradient) */}
          <section className="hidden md:block md:w-1/2 relative overflow-hidden group">
            <div className="absolute inset-0 split-screen-image transition-transform duration-700 group-hover:scale-105"></div>
            <div className="absolute bottom-16 left-16 z-10 max-w-lg">
              <h2 className="login-display text-[40px] leading-[1.1] tracking-[-0.01em] font-bold text-white drop-shadow-2xl">
                Where the Vision<br />Takes Center Stage.
              </h2>
              <div className="login-spotlight-accent"></div>
            </div>
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_20%_30%,_rgba(112,93,0,0.05)_0%,_transparent_50%)]"></div>
          </section>

          {/* Login Column */}
          <section className="w-full md:w-1/2 flex items-center justify-center bg-[#f8f9fa] px-6 md:px-0">
            <div className="w-full max-w-md p-6 md:p-16">
              <div className="mb-12">
                <h1 className="login-display text-[40px] leading-[48px] font-bold text-[#191c1d] mb-2">Sign In</h1>
                <div className="login-spotlight-accent"></div>
                <p className="login-body text-[16px] leading-[24px] text-[#5f5e5e] mt-6">Welcome back to the industry&apos;s premier creative network.</p>
              </div>

              <form className="space-y-6" onSubmit={handleSubmit}>
                <div>
                  <label className="block login-body text-[14px] font-semibold tracking-[0.05em] text-[#5f5e5e] mb-2" htmlFor="email">Professional Email</label>
                  <input
                    className="w-full bg-white border-0 gallery-shadow-l1 focus:ring-1 focus:ring-[#191c1d] rounded-[0.125rem] p-4 text-[#191c1d] outline-none transition-all duration-200"
                    id="email"
                    name="email"
                    placeholder="name@studio.com"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block login-body text-[14px] font-semibold tracking-[0.05em] text-[#5f5e5e]" htmlFor="password">Password</label>
                    <Link className="login-body text-[12px] font-medium text-[#705d00] hover:underline" href="#">Forgot Password?</Link>
                  </div>
                  <input
                    className="w-full bg-white border-0 gallery-shadow-l1 focus:ring-1 focus:ring-[#191c1d] rounded-[0.125rem] p-4 text-[#191c1d] outline-none transition-all duration-200"
                    id="password"
                    name="password"
                    placeholder="••••••••"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                {error && (
                  <div className="login-body text-[14px] text-[#ba1a1a]">{error}</div>
                )}

                <button
                  className="w-full bg-[#ffd700] text-[#705e00] login-body text-[14px] font-bold tracking-wider py-4 rounded-[0.125rem] hover:bg-[#ebc700] transition-colors duration-300 disabled:opacity-70 disabled:cursor-not-allowed"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "SIGNING IN…" : "SIGN IN"}
                </button>
              </form>

              <div className="mt-12 text-center">
                <p className="login-body text-[16px] leading-[24px] text-[#5f5e5e]">
                  New to StageLight?
                  <Link className="text-[#705d00] font-semibold hover:underline ml-1" href="/register">Request an Invite</Link>
                </p>
              </div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="w-full bg-[#f8f9fa]">
          <div className="flex flex-col md:flex-row justify-between items-center w-full px-5 md:px-16 py-6 max-w-[1440px] mx-auto border-t border-[#e1e3e4]">
            <div className="login-body text-[12px] text-[#5f5e5e]">© 2024 StageLight International. All rights reserved.</div>
            <div className="flex gap-6 mt-4 md:mt-0">
              <Link className="login-body text-[12px] text-[#5f5e5e] hover:text-[#705d00] underline transition-all duration-200" href="/privacy">Privacy Policy</Link>
              <Link className="login-body text-[12px] text-[#5f5e5e] hover:text-[#705d00] underline transition-all duration-200" href="/terms">Terms of Service</Link>
              <Link className="login-body text-[12px] text-[#5f5e5e] hover:text-[#705d00] underline transition-all duration-200" href="#">Contact</Link>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
