import { useEffect, useState } from "react";
import { api } from "../api.js";

const BLANK = { code: "", name: "", venue: "", category: "concert", starts_at: "", price: "", seats_available: "" };

export default function Admin() {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(BLANK);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const load = () => api("/api/events/search").then(setEvents).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const save = async () => {
    const body = { ...form, price: Number(form.price), seats_available: Number(form.seats_available) };
    try {
      await api(editingId ? `/api/events/${editingId}` : "/api/events", { method: editingId ? "PUT" : "POST", body });
      setForm(BLANK); setEditingId(null); setError(""); load();
    } catch (e) { setError(e.message); }
  };
  const remove = async (id) => { if (confirm("Delete this event?")) { await api(`/api/events/${id}`, { method: "DELETE" }); load(); } };
  const addSeats = async (id) => {
    const seats = Number(prompt("Seats to add?"));
    if (seats > 0) try { await api(`/api/events/${id}/add-seats`, { method: "POST", body: { seats } }); load(); } catch (e) { setError(e.message); }
  };
  const edit = (e) => { setEditingId(e.id); setForm({ ...e, starts_at: e.starts_at.slice(0, 16) }); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-5">
      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <h2 className="text-xl font-bold sm:col-span-2 lg:col-span-4">{editingId ? "Update event" : "Add event"}</h2>
        {[["code", "Event code"], ["name", "Name"], ["venue", "Venue"]].map(([k, p]) => (
          <input key={k} className="input" placeholder={p} value={form[k]} onChange={set(k)} />))}
        <select className="input" value={form.category} onChange={set("category")}>
          {["concert", "conference", "sports", "theatre"].map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className="input" type="datetime-local" value={form.starts_at} onChange={set("starts_at")} />
        <input className="input" type="number" placeholder="Price" value={form.price} onChange={set("price")} />
        <input className="input" type="number" placeholder="Seats" value={form.seats_available} onChange={set("seats_available")} />
        <button className="btn" onClick={save}>{editingId ? "Update" : "Add"}</button>
        {editingId && <button className="btn-ghost" onClick={() => { setEditingId(null); setForm(BLANK); }}>Cancel edit</button>}
        {error && <p className="text-red-400 sm:col-span-2 lg:col-span-4">{error}</p>}
      </div>
      <div className="space-y-2">
        {events.map((e) => (
          <div key={e.id} className="card flex flex-wrap items-center justify-between gap-2">
            <div><p className="font-semibold">{e.name} <span className="text-xs text-slate-500">({e.code})</span></p>
              <p className="text-sm text-slate-400">{e.venue} · ₹{e.price} · {e.seats_available} seats · {new Date(e.starts_at + "Z").toLocaleString()}</p></div>
            <div className="flex gap-2">
              <button className="btn-ghost" onClick={() => addSeats(e.id)}>+ Seats</button>
              <button className="btn-ghost" onClick={() => edit(e)}>Edit</button>
              <button className="btn-ghost text-red-400" onClick={() => remove(e.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
