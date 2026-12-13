import { useState } from "react";
import { auth } from "./api.js";
import AuthPage from "./components/AuthPage.jsx";
import Events from "./components/Events.jsx";
import Bookings from "./components/Bookings.jsx";
import Admin from "./components/Admin.jsx";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!auth.token());
  const [tab, setTab] = useState("events");
  const isAdmin = auth.role() === "admin";

  if (!loggedIn) return <AuthPage onLogin={() => setLoggedIn(true)} />;

  const tabs = [["events", "Events"], ["bookings", "My Bookings"], ...(isAdmin ? [["admin", "Admin"]] : [])];
  return (
    <div className="min-h-screen text-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 p-4">
          <h1 className="bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-2xl font-extrabold text-transparent">🎟 TicketHub</h1>
          <nav className="flex flex-wrap gap-2">
            {tabs.map(([key, label]) => (
              <button key={key} onClick={() => setTab(key)}
                className={`rounded-lg px-3 py-1.5 text-sm ${tab === key ? "bg-violet-600" : "text-slate-300 hover:bg-slate-800"}`}>{label}</button>
            ))}
            <button className="btn-ghost" onClick={() => { auth.clear(); setLoggedIn(false); }}>Logout</button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4">
        {tab === "events" && <Events />}
        {tab === "bookings" && <Bookings />}
        {tab === "admin" && isAdmin && <Admin />}
      </main>
    </div>
  );
}
