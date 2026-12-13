import { useEffect, useState } from "react";
import { api } from "../api.js";

const EMPTY = { name: "", venue: "", category: "", min_price: "", max_price: "", date_from: "", date_to: "" };
const CATEGORIES = ["", "concert", "conference", "sports", "theatre"];

export default function Events() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(EMPTY);
  const [message, setMessage] = useState(null);
  const [booking, setBooking] = useState(null); // event being booked
  const [tickets, setTickets] = useState(1);

  const load = async (f = filters) => {
    const hasFilter = Object.values(f).some(Boolean);
    try {
      const data = await api(hasFilter ? "/api/events/search" : "/api/events", { params: f });
      setEvents(data.filter((e) => new Date(e.starts_at + "Z") > new Date() || true));
    } catch (e) { setMessage({ error: e.message }); }
  };
  useEffect(() => { load(EMPTY); }, []);

  const confirmBooking = async () => {
    try {
      await api(`/api/events/${booking.id}/book`, { method: "POST", body: { tickets: Number(tickets) } });
      setMessage({ ok: `Booked ${tickets} ticket(s) for ${booking.name}!` });
      setBooking(null); setTickets(1); load();
    } catch (e) { setMessage({ error: e.message }); }
  };

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const started = (e) => new Date(e.starts_at + "Z") <= new Date();

  return (
    <div className="space-y-5">
      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input className="input" placeholder="Name" value={filters.name} onChange={set("name")} />
        <input className="input" placeholder="Venue" value={filters.venue} onChange={set("venue")} />
        <select className="input" value={filters.category} onChange={set("category")}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c || "All categories"}</option>)}
        </select>
        <div className="flex gap-2">
          <input className="input" type="number" placeholder="Min ₹" value={filters.min_price} onChange={set("min_price")} />
          <input className="input" type="number" placeholder="Max ₹" value={filters.max_price} onChange={set("max_price")} />
        </div>
        <input className="input" type="datetime-local" value={filters.date_from} onChange={set("date_from")} />
        <input className="input" type="datetime-local" value={filters.date_to} onChange={set("date_to")} />
        <button className="btn" onClick={() => load()}>Search</button>
        <button className="btn-ghost" onClick={() => { setFilters(EMPTY); load(EMPTY); }}>Reset</button>
      </div>

      {message && <p className={`rounded-lg p-3 text-sm ${message.error ? "bg-red-950 text-red-300" : "bg-emerald-950 text-emerald-300"}`}>{message.error || message.ok}</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((e) => {
          const soldOut = e.seats_available === 0, over = started(e);
          return (
            <div key={e.id} className="card flex flex-col gap-2">
              <span className="w-fit rounded-full bg-violet-900 px-2 py-0.5 text-xs uppercase text-violet-200">{e.category}</span>
              <h3 className="text-xl font-bold">{e.name}</h3>
              <p className="text-sm text-slate-400">📍 {e.venue}</p>
              <p className="text-sm text-slate-400">🗓 {new Date(e.starts_at + "Z").toLocaleString()}</p>
              <div className="mt-auto flex items-center justify-between pt-2">
                <div><p className="text-lg font-semibold">₹{e.price}</p><p className="text-xs text-slate-500">{e.seats_available} seats left</p></div>
                <button className="btn" disabled={soldOut || over} onClick={() => setBooking(e)}>
                  {over ? "Started" : soldOut ? "Sold out" : "Book"}
                </button>
              </div>
            </div>
          );
        })}
        {events.length === 0 && <p className="text-slate-500">No events found.</p>}
      </div>

      {booking && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/70 p-4">
          <div className="card w-full max-w-sm space-y-3">
            <h3 className="text-xl font-bold">Book {booking.name}</h3>
            <label className="text-sm text-slate-400">Number of tickets (max {booking.seats_available})</label>
            <input className="input" type="number" min="1" max={booking.seats_available} value={tickets} onChange={(e) => setTickets(e.target.value)} />
            <p className="text-slate-300">Total: ₹{(booking.price * (Number(tickets) || 0)).toFixed(2)}</p>
            <div className="flex gap-2"><button className="btn flex-1" onClick={confirmBooking}>Confirm</button>
              <button className="btn-ghost" onClick={() => setBooking(null)}>Close</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
