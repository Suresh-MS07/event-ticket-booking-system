import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Bookings() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const load = () => api("/api/bookings/me").then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    try { await api(`/api/bookings/${id}/cancel`, { method: "POST" }); setError(""); load(); }
    catch (e) { setError(e.message); }
  };

  return (
    <div className="space-y-3">
      <h2 className="text-2xl font-bold">My Bookings</h2>
      {error && <p className="text-red-400">{error}</p>}
      {rows.length === 0 && <p className="text-slate-500">No bookings yet.</p>}
      {rows.map((b) => (
        <div key={b.id} className="card flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-lg font-semibold">{b.event_name}</p>
            <p className="text-sm text-slate-400">{b.tickets} ticket(s) · ₹{b.total_price} · booked {new Date(b.booked_at + "Z").toLocaleString()}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-xs ${b.status === "confirmed" ? "bg-emerald-900 text-emerald-200" : "bg-slate-800 text-slate-400"}`}>{b.status}</span>
            {b.can_cancel && <button className="btn-ghost" onClick={() => cancel(b.id)}>Cancel</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
