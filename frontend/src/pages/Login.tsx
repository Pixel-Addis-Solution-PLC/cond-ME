import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import api from "../lib/api";

export default function Login() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      queryClient.clear();
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  const DEMO_ACCOUNTS = [
    { label: "Admin", email: "admin@logalto.com", password: "admin123" },
    { label: "Manager", email: "manager@logalto.com", password: "manager123" },
  ];

  return (
    <div className="flex items-center justify-center h-screen w-screen overflow-hidden bg-white">
      <div className="w-full max-w-[460px] flex flex-col px-6 sm:px-10">
        {/* Logo */}
        <div className="flex items-center gap-4 mb-10 self-center">
          <img src="/cond-logo.png" alt="COND Logo" className="h-16 w-auto object-contain" />
        </div>

        {/* Demo accounts */}
        <div className="flex items-center gap-2 mb-6 self-center">
          <span className="text-[11px] text-gray-400 font-medium">Quick fill:</span>
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              onClick={() => { setEmail(acc.email); setPassword(acc.password); }}
              className="text-[11px] font-semibold px-3 py-1 rounded-full border border-primary/30 text-primary hover:bg-primary hover:text-white transition-all"
            >
              {acc.label}
            </button>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 w-full">
          {/* Email */}
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-lg px-4 py-3.5 gap-3 transition-all focus-within:bg-white focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="2" className="shrink-0">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="M2 7l10 7 10-7" />
            </svg>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email"
              required
              className="bg-transparent text-gray-900 placeholder-gray-400 outline-none flex-1 text-sm font-medium"
            />
          </div>

          {/* Password */}
          <div className="flex items-center bg-gray-50 border border-gray-200 rounded-lg px-4 py-3.5 gap-3 transition-all focus-within:bg-white focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="2" className="shrink-0">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 018 0v4" />
            </svg>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Password"
              required
              className="bg-transparent text-gray-900 placeholder-gray-400 outline-none flex-1 text-sm font-medium"
            />
          </div>

          {error && <p className="text-red-600 text-sm font-medium bg-red-50 px-3 py-2 rounded-md border border-red-100">{error}</p>}

          {/* Footer row */}
          <div className="flex items-center justify-between gap-4 mt-4">
            <button type="button" className="text-gray-500 text-[13px] hover:text-primary transition-colors">
              Forgot password?
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-primary text-white px-10 py-2.5 rounded-full text-[13px] font-bold tracking-widest hover:bg-primary/90 transition-all shadow-md shadow-primary/20 disabled:opacity-60 whitespace-nowrap uppercase"
            >
              {loading ? "..." : "Login"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
