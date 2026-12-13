import { useState } from "react";
import { api, auth } from "../api.js";

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    try {
      if (mode === "register") await api("/api/auth/register", { method: "POST", body: form });
      const { token, role } = await api("/api/auth/login", { method: "POST", body: form });
      auth.save(token, role);
      onLogin();
    } catch (e) { setError(e.message); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-violet-950 to-slate-950 p-4">
      <div className="card w-full max-w-sm space-y-4">
        <h1 className="text-center text-3xl font-extrabold text-white">🎟 TicketHub</h1>
        <p className="text-center text-slate-400">{mode === "login" ? "Welcome back" : "Create your account"}</p>
        <input className="input" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input className="input" type="password" placeholder="Password (min 6)" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className="btn w-full" onClick={submit}>{mode === "login" ? "Log in" : "Register"}</button>
        <button className="w-full text-sm text-violet-300" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "New here? Register" : "Have an account? Log in"}
        </button>
      </div>
    </div>
  );
}
