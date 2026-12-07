"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { register } from "@/lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("ARTIST");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function isWorkEmail(emailStr: string): boolean {
    const freeDomains = [
      "gmail.com", "yahoo.com", "hotmail.com", "outlook.com",
      "icloud.com", "aol.com", "zoho.com", "proton.me", "protonmail.com",
      "mail.com", "yandex.com", "gmx.com", "live.com", "msn.com",
    ];
    const domain = emailStr.split("@")[1]?.toLowerCase().trim();
    if (!domain) return false;
    return !freeDomains.includes(domain);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!acceptedTerms) {
      setError("Please accept the Terms of Service and Privacy Policy");
      return;
    }

    if (role === "HIRER" && !isWorkEmail(email)) {
      setError("Hirers must register with a valid company work email (e.g. name@company.com). Free public emails like @gmail, @yahoo, etc. are not accepted.");
      return;
    }

    setLoading(true);
    try {
      await register(email, password, role, firstName.trim(), lastName.trim() || " ");
      router.push("/login?registered=true");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=Hanken+Grotesk:wght@400;500;600&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap');

        .reg-display { font-family: 'Syne', sans-serif; }
        .reg-body { font-family: 'Hanken Grotesk', sans-serif; }

        .reg-page .material-symbols-outlined {
            font-family: 'Material Symbols Outlined';
            font-weight: normal;
            font-style: normal;
            line-height: 1;
            letter-spacing: normal;
            text-transform: none;
            display: inline-block;
            white-space: nowrap;
            direction: ltr;
            font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
        }
        .spotlight-accent::after {
            content: '';
            display: block;
            width: 80px;
            height: 6px;
            background-color: #ffd700;
            margin-top: 12px;
        }
        .gallery-card-shadow {
            box-shadow: 0px 2px 4px rgba(0,0,0,0.02), 0px 1px 2px rgba(0,0,0,0.03);
        }
        .reg-fade-in {
            animation: regFadeIn 0.8s ease-out forwards;
        }
        @keyframes regFadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
      `}} />

      <div className="reg-page reg-body bg-[#f8f9fa] text-[#191c1d] min-h-screen overflow-x-hidden">
        {/* TopNavBar */}
        <nav className="fixed top-0 w-full z-50 bg-[#f8f9fa]/80 backdrop-blur-3xl border-b border-[#d0c6ab]/30 h-20 flex justify-between items-center px-5 md:px-16">
          <div className="reg-display text-[40px] leading-[48px] font-bold text-[#191c1d] tracking-tighter">StageLight</div>
          <div className="hidden md:flex items-center gap-2">
            <Link className="reg-body text-[14px] font-semibold tracking-[0.05em] text-[#4d4732] hover:text-[#191c1d] transition-colors px-4" href="/explore">Talent</Link>
            <Link className="reg-body text-[14px] font-semibold tracking-[0.05em] text-[#4d4732] hover:text-[#191c1d] transition-colors px-4" href="/opportunities">Production</Link>
            <Link className="ml-4 px-6 py-2 bg-[#ffd700] text-[#705e00] reg-body text-[14px] font-semibold tracking-[0.05em] rounded-[0.25rem] active:scale-95 duration-150 transition-all" href="/login">Sign In</Link>
          </div>
          <div className="md:hidden flex items-center gap-4">
            <span className="material-symbols-outlined text-[#705d00]">search</span>
            <span className="material-symbols-outlined text-[#705d00]">menu</span>
          </div>
        </nav>

        <main className="pt-20 min-h-screen flex flex-col md:flex-row max-w-[1440px] mx-auto">
          {/* Content Side */}
          <div className="flex-1 px-5 md:px-16 py-12 md:py-24 flex flex-col justify-center reg-fade-in">
            <div className="mb-12">
              <span className="reg-body text-[14px] font-semibold text-[#705d00] tracking-[0.2em] mb-4 block">ENTER THE SPOTLIGHT</span>
              <h1 className="reg-display text-[32px] leading-[40px] md:text-[64px] md:leading-[72px] font-extrabold tracking-[-0.02em] text-[#191c1d] spotlight-accent mb-8">Join the Elite Network.</h1>
              <p className="reg-body text-[18px] leading-[28px] text-[#5f5e5e] max-w-xl">
                Elevate your professional trajectory in the entertainment industry. Connect with world-class talent, high-impact productions, and an archive of creative excellence.
              </p>
            </div>

            {/* Bento Grid Highlights */}
            <div className="grid grid-cols-2 gap-6 max-w-xl">
              <div className="p-6 bg-white gallery-card-shadow rounded-[0.25rem]">
                <span className="material-symbols-outlined text-[#705d00] mb-4" style={{ fontVariationSettings: "'FILL' 1" }}>movie_filter</span>
                <h3 className="reg-body text-[14px] font-semibold tracking-[0.05em] text-[#191c1d] mb-2">Exclusive Castings</h3>
                <p className="reg-body text-[12px] leading-[16px] text-[#4d4732]">Access unlisted opportunities in film and stage.</p>
              </div>
              <div className="p-6 bg-white gallery-card-shadow rounded-[0.25rem]">
                <span className="material-symbols-outlined text-[#705d00] mb-4" style={{ fontVariationSettings: "'FILL' 1" }}>hub</span>
                <h3 className="reg-body text-[14px] font-semibold tracking-[0.05em] text-[#191c1d] mb-2">Global Network</h3>
                <p className="reg-body text-[12px] leading-[16px] text-[#4d4732]">Seamlessly collaborate with artists across continents.</p>
              </div>
            </div>
          </div>

          {/* Form Side */}
          <div className="flex-1 px-5 md:px-16 py-12 md:py-24 bg-[#f3f4f5]/30 flex items-center justify-center">
            <div className="w-full max-w-md bg-white p-8 md:p-12 gallery-card-shadow rounded-[0.25rem] border border-[#d0c6ab]/10 reg-fade-in" style={{ animationDelay: "0.2s" }}>
              <h2 className="reg-display text-[24px] leading-[32px] font-bold text-[#191c1d] mb-8">Registration</h2>
              <form className="space-y-6" onSubmit={handleSubmit}>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="reg-body text-[12px] font-medium text-[#5f5e5e] px-1">First Name</label>
                    <input
                      className="bg-white border-none gallery-card-shadow px-4 py-3 text-[#191c1d] focus:ring-1 focus:ring-[#191c1d] transition-all outline-none rounded-[0.125rem]"
                      placeholder="Julian"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="reg-body text-[12px] font-medium text-[#5f5e5e] px-1">Last Name</label>
                    <input
                      className="bg-white border-none gallery-card-shadow px-4 py-3 text-[#191c1d] focus:ring-1 focus:ring-[#191c1d] transition-all outline-none rounded-[0.125rem]"
                      placeholder="Sterling"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="reg-body text-[12px] font-medium text-[#5f5e5e] px-1">Professional Email</label>
                  <input
                    className="bg-white border-none gallery-card-shadow px-4 py-3 text-[#191c1d] focus:ring-1 focus:ring-[#191c1d] transition-all outline-none rounded-[0.125rem]"
                    placeholder="julian@stagelight.pro"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="reg-body text-[12px] font-medium text-[#5f5e5e] px-1">Professional Role</label>
                  <select
                    className="bg-white border-none gallery-card-shadow px-4 py-3 text-[#191c1d] focus:ring-1 focus:ring-[#191c1d] transition-all outline-none rounded-[0.125rem] appearance-none cursor-pointer"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    required
                  >
                    <option value="ARTIST">Actor / Performer / Talent</option>
                    <option value="HIRER">Director / Casting / Producer</option>
                    <option value="FAN">Industry Enthusiast / Fan</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="reg-body text-[12px] font-medium text-[#5f5e5e] px-1">Create Password</label>
                  <input
                    className="bg-white border-none gallery-card-shadow px-4 py-3 text-[#191c1d] focus:ring-1 focus:ring-[#191c1d] transition-all outline-none rounded-[0.125rem]"
                    placeholder="••••••••"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                  />
                </div>
                <div className="flex items-start gap-3 py-2">
                  <input
                    className="mt-1 rounded-sm border-[#d0c6ab] text-[#705d00] focus:ring-[#705d00] h-4 w-4"
                    id="terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                  />
                  <label className="reg-body text-[12px] leading-[16px] text-[#4d4732]" htmlFor="terms">
                    I agree to the <Link className="text-[#705d00] hover:underline" href="/terms">Terms of Service</Link> and acknowledge the <Link className="text-[#705d00] hover:underline" href="/privacy">Privacy Policy</Link> regarding my portfolio data.
                  </label>
                </div>

                {error && (
                  <div className="reg-body text-[14px] text-[#ba1a1a]">{error}</div>
                )}

                <button
                  className="w-full py-4 bg-[#ffd700] text-[#705e00] reg-body text-[14px] font-semibold tracking-[0.05em] rounded-[0.125rem] hover:bg-[#ffe16d] transition-colors active:scale-[0.98] duration-150 mt-4 disabled:opacity-70 disabled:cursor-not-allowed"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Creating Profile…" : "Create Professional Profile"}
                </button>
                <div className="text-center pt-4">
                  <p className="reg-body text-[12px] text-[#4d4732]">
                    Already a member? <Link className="text-[#705d00] font-bold hover:underline" href="/login">Sign In</Link>
                  </p>
                </div>
              </form>
            </div>
          </div>
        </main>

        {/* Visual Anchor Section */}
        <section className="max-w-[1440px] mx-auto px-5 md:px-16 py-24 border-t border-[#d0c6ab]/10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[400px]">
            <div className="relative rounded-[0.25rem] overflow-hidden gallery-card-shadow col-span-1 md:col-span-2">
              <img
                className="w-full h-full object-cover"
                alt="A sophisticated, high-end theater interior with rows of velvet seating and a brightly lit stage in the distance."
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuD5CbyluRXsnUDCGZ4vCr3qJYF1cqAcWEplxI89OewAOB_2htxnrwETj-VVKvmkjrj_g-fDauAWjUsWKXWA-xl2CMZovjrOH3PHemkVCwlOkFITIAJ0gpAnOObMQESui8RfY6wGYlPMbyCv5PAFqVq5gnlWSbHE-8nlhfgYXLczb77KLn6nKQZrI-nvtYuS_hwNHa41x1mSSg1ue_HTISSUaIa_vI0fPEAqDXBeiRYAy-Ke6Q3iGjNF_HHr2pRPCyLwhSetoc_DzJAu"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent flex items-end p-12">
                <h3 className="text-white reg-display text-[24px] leading-[32px] font-bold">Your stage is waiting.</h3>
              </div>
            </div>
            <div className="relative rounded-[0.25rem] overflow-hidden gallery-card-shadow">
              <img
                className="w-full h-full object-cover"
                alt="A close-up, editorial-style photograph of a professional film camera on a gimbal against a minimalist studio backdrop."
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBpVaDYdurJWab39C4uaPThG8Pe1ffMAvNUREg1W0OVQE7a1PJt83nBOZceNmvNo0t2NdBFHdHi1jFBA3LPG5bvpfjokEP1U6vR1ezE2gcRd6xz6c_qIOBU_lgIG7xE50ySAWoN5y5XbDuOwXjiyV8d0mBIQeolyP8ljKr5ZclGRbGU-shUw6z7zjjJNIYVv710rPJVxOwMnKI1pcqq5Oz0TwG01ptJvDPmsSRNeq3Le7q_f6RSzAp4k6gfc_AGP-LPoC0VQ4bNWCoP"
              />
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="w-full py-12 bg-white border-t border-[#d0c6ab]/10">
          <div className="flex flex-col md:flex-row justify-between items-center px-5 md:px-16 max-w-[1440px] mx-auto gap-8">
            <div className="flex flex-col items-center md:items-start gap-4">
              <div className="reg-display text-[40px] leading-[48px] text-[#191c1d] tracking-tighter font-bold">StageLight</div>
              <p className="reg-body text-[12px] text-[#4d4732]">© 2024 StageLight Entertainment Platform. All rights reserved.</p>
            </div>
            <div className="flex flex-wrap justify-center gap-x-8 gap-y-4">
              <Link className="reg-body text-[16px] text-[#4d4732] hover:text-[#705d00] transition-colors" href="/privacy">Privacy Policy</Link>
              <Link className="reg-body text-[16px] text-[#4d4732] hover:text-[#705d00] transition-colors" href="/terms">Terms of Service</Link>
              <Link className="reg-body text-[16px] text-[#4d4732] hover:text-[#705d00] transition-colors" href="/privacy">Cookie Policy</Link>
              <Link className="reg-body text-[16px] text-[#4d4732] hover:text-[#705d00] transition-colors" href="/messages">Contact Support</Link>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
