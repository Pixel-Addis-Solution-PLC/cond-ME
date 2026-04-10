import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";

export default function Login() {
  const navigate = useNavigate();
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
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  const photos = [
    "https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?w=300&q=80",
    "https://images.unsplash.com/photo-1504432842672-1a79f78e4084?w=300&q=80",
    "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=300&q=80",
    "https://images.unsplash.com/photo-1542810634-71277d95dcbb?w=300&q=80",
    "https://images.unsplash.com/photo-1509099836639-18ba1795216d?w=300&q=80",
    "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=300&q=80",
    "https://images.unsplash.com/photo-1497486751825-1233686d5d80?w=300&q=80",
    "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?w=300&q=80",
    "https://images.unsplash.com/photo-1550399105-c4db5fb85c18?w=300&q=80",
    "https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=300&q=80",
    "https://images.unsplash.com/photo-1526976668912-1a811878dd37?w=300&q=80",
    "https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=300&q=80",
  ];

  return (
    <div className="flex flex-col md:flex-row h-screen w-screen overflow-hidden">
      {/* Left Panel — uses app primary color */}
      <div className="w-full md:w-[50%] bg-primary flex flex-col justify-center px-6 sm:px-10 md:px-16 py-8 md:py-0">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-8 md:mb-12">
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" className="md:w-9 md:h-9">
            <path d="M18 4L32 28H4L18 4Z" fill="white" opacity="0.9" />
            <path d="M10 20L18 8L26 20" fill="white" />
          </svg>
          <span className="text-white text-2xl md:text-3xl font-light tracking-wide">condalto</span>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full max-w-[460px]">
          {/* Email */}
          <div className="flex items-center bg-primary-600 rounded px-4 py-3 gap-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" className="shrink-0">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="M2 7l10 7 10-7" />
            </svg>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email"
              required
              className="bg-transparent text-white placeholder-white/70 outline-none flex-1 text-sm"
            />
          </div>

          {/* Password */}
          <div className="flex items-center bg-primary-600 rounded px-4 py-3 gap-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" className="shrink-0">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 018 0v4" />
            </svg>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Password"
              required
              className="bg-transparent text-white placeholder-white/70 outline-none flex-1 text-sm"
            />
          </div>

          {error && <p className="text-white/90 text-sm">{error}</p>}

          {/* Footer row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-2 mt-2">
            <button type="button" className="text-white text-sm underline-offset-2 hover:underline text-center sm:text-left">
              Forgot password ?
            </button>
            <button
              type="submit"
              disabled={loading}
              className="border border-white text-white px-8 py-2 rounded-full text-sm hover:bg-white hover:text-primary transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? "..." : "LOGIN"}
            </button>
          </div>
        </form>
      </div>

      {/* Right Panel — photo mosaic with primary overlay */}
      <div className="hidden md:flex flex-1 relative overflow-hidden">
        <div className="grid grid-cols-3 grid-rows-4 h-full w-full gap-1">
          {photos.map((src, i) => (
            <div key={i} className="relative overflow-hidden">
              <img src={src} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-primary/50" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
