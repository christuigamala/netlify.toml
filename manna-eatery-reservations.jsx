import { useState, useEffect } from "react";

const SUPABASE_URL = "https://qogqfbarwbdhqcnyuxrd.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvZ3FmYmFyd2JkaHFjbnl1eHJkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc0NTM4MjQsImV4cCI6MjA5MzAyOTgyNH0.gK9vdJlOsPvKchn1TiSVf0U1EresDIaSBKMj6pOu1nA";

async function supabaseRequest(method, path, body) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      "Prefer": method === "POST" ? "return=representation" : "",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.status === 204 ? null : res.json();
}

const BEDS = [
  { id: 1, name: "Day Bed 1" },
  { id: 2, name: "Day Bed 2" },
  { id: 3, name: "Day Bed 3" },
  { id: 4, name: "Day Bed 4" },
  { id: 5, name: "Day Bed 5" },
  { id: 6, name: "Day Bed 6" },
];

function formatIDR(amount) {
  return "IDR " + amount.toLocaleString("id-ID");
}

function getDayInfo(dateStr) {
  if (!dateStr) return { day: "", isJazzNight: false };
  const d = new Date(dateStr + "T00:00:00");
  const day = d.toLocaleDateString("en-US", { weekday: "long" });
  return { day, isJazzNight: day === "Friday" };
}

function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

export default function App() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: "", phone: "", email: "",
    date: getTodayStr(), bedId: "", guests: 2, notes: "",
  });
  const [submitted, setSubmitted] = useState(null);
  const [view, setView] = useState("book");
  const [adminPin, setAdminPin] = useState("");
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [pinError, setPinError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const { day, isJazzNight } = getDayInfo(form.date);
  const reservedBedIdsForDate = reservations
    .filter((r) => r.date === form.date)
    .map((r) => r.bed_id);

  useEffect(() => { fetchReservations(); }, []);

  async function fetchReservations() {
    setLoading(true);
    try {
      const data = await supabaseRequest("GET", "reservations?order=date.asc,created_at.asc");
      setReservations(data || []);
    } catch (e) {
      setError("Could not load reservations. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit() {
    if (!form.name || !form.phone || !form.date || !form.bedId) return;
    setSubmitting(true);
    setError(null);
    const bed = BEDS.find((b) => b.id === parseInt(form.bedId));
    try {
      const [newRes] = await supabaseRequest("POST", "reservations", {
        name: form.name,
        phone: form.phone,
        email: form.email,
        date: form.date,
        bed_id: parseInt(form.bedId),
        bed_name: bed.name,
        guests: parseInt(form.guests),
        notes: form.notes,
      });
      setReservations((prev) => [...prev, newRes]);
      setSubmitted({ ...newRes, bed });
      setForm({ name: "", phone: "", email: "", date: getTodayStr(), bedId: "", guests: 2, notes: "" });
    } catch (e) {
      setError("Booking failed. That bed may already be taken. Please refresh and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelReservation(id) {
    if (!window.confirm("Cancel this reservation?")) return;
    try {
      await supabaseRequest("DELETE", `reservations?id=eq.${id}`);
      setReservations((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      setError("Could not cancel reservation.");
    }
  }

  function handleAdminLogin() {
    if (adminPin === "1234") {
      setAdminUnlocked(true);
      setPinError(false);
      fetchReservations();
    } else {
      setPinError(true);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0d0b07", fontFamily: "'Georgia', serif", color: "#e8dcc8" }}>

      {/* Header */}
      <div style={{
        borderBottom: "1px solid #3a2f1e", padding: "0 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "#0d0b07", position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{ padding: "20px 0" }}>
          <div style={{ fontSize: 11, letterSpacing: 6, color: "#b8860b", textTransform: "uppercase", marginBottom: 2 }}>Est. Bali</div>
          <div style={{ fontSize: 28, letterSpacing: 2, color: "#f0e0b0" }}>Manna Eatery</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {[["book", "RESERVE"], ["admin", "ADMIN"]].map(([v, label]) => (
            <button key={v} onClick={() => setView(v)} style={{
              background: view === v ? "#b8860b" : "transparent",
              color: view === v ? "#0d0b07" : "#b8860b",
              border: "1px solid #b8860b", padding: "8px 20px",
              cursor: "pointer", fontSize: 12, letterSpacing: 2, fontFamily: "Georgia, serif",
            }}>{label}</button>
          ))}
        </div>
      </div>

      {/* Hero */}
      {view === "book" && (
        <div style={{ textAlign: "center", padding: "60px 32px 40px", borderBottom: "1px solid #2a1f10" }}>
          <div style={{ fontSize: 11, letterSpacing: 6, color: "#b8860b", textTransform: "uppercase", marginBottom: 16 }}>Day Bed Reservations</div>
          <div style={{ fontSize: 42, color: "#f0e0b0", lineHeight: 1.2, marginBottom: 16, fontStyle: "italic" }}>Reserve Your Spot</div>
          <div style={{ color: "#a09070", fontSize: 15, maxWidth: 480, margin: "0 auto" }}>
            Six exclusive day beds · Minimum spend {formatIDR(500000)} · 🎷 Jazz Night every Friday
          </div>
        </div>
      )}

      {/* Success banner */}
      {submitted && (
        <div style={{
          margin: "24px auto", maxWidth: 560, background: "#1a2e1a",
          border: "1px solid #2d6a2d", padding: "20px 24px", position: "relative",
        }}>
          <div style={{ fontSize: 13, letterSpacing: 3, color: "#4caf50", marginBottom: 8 }}>✓ RESERVATION CONFIRMED</div>
          <div style={{ color: "#e8dcc8", fontSize: 15 }}>
            <strong>{submitted.name}</strong> — {submitted.bed_name} on{" "}
            <strong>{new Date(submitted.date + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</strong>
          </div>
          <div style={{ color: "#a09070", fontSize: 13, marginTop: 4 }}>
            Minimum spend: {formatIDR(500000)} · {submitted.guests} guest{submitted.guests > 1 ? "s" : ""}
          </div>
          <button onClick={() => setSubmitted(null)} style={{
            position: "absolute", top: 12, right: 16,
            background: "none", border: "none", color: "#4caf50", cursor: "pointer", fontSize: 18,
          }}>×</button>
        </div>
      )}

      {error && (
        <div style={{ margin: "16px auto", maxWidth: 560, background: "#2e1a1a", border: "1px solid #c0392b", padding: "14px 20px", color: "#e74c3c", fontSize: 13 }}>
          ⚠ {error}
        </div>
      )}

      {/* Booking Form */}
      {view === "book" && (
        <div style={{ maxWidth: 640, margin: "40px auto", padding: "0 24px 60px" }}>

          <Section label="Select Date">
            <input type="date" name="date" value={form.date} min={getTodayStr()} onChange={handleChange} style={inputStyle} />
            {form.date && (
              <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ color: "#a09070", fontSize: 13 }}>{day}</span>
                {isJazzNight && (
                  <span style={{ background: "#2a1a00", border: "1px solid #b8860b", color: "#b8860b", fontSize: 11, letterSpacing: 2, padding: "3px 10px" }}>
                    🎷 JAZZ NIGHT
                  </span>
                )}
              </div>
            )}
          </Section>

          <Section label="Choose Your Day Bed">
            {loading ? (
              <div style={{ color: "#6a5a3a", fontSize: 13, padding: "20px 0" }}>Checking availability...</div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                {BEDS.map((bed) => {
                  const isReserved = reservedBedIdsForDate.includes(bed.id);
                  const isSelected = form.bedId === String(bed.id);
                  return (
                    <button key={bed.id} disabled={isReserved}
                      onClick={() => !isReserved && setForm((f) => ({ ...f, bedId: String(bed.id) }))}
                      style={{
                        background: isReserved ? "#1a1510" : isSelected ? "#b8860b" : "#1a1510",
                        border: isReserved ? "1px solid #2a2018" : isSelected ? "1px solid #b8860b" : "1px solid #3a2f1e",
                        color: isReserved ? "#3a3020" : isSelected ? "#0d0b07" : "#e8dcc8",
                        padding: "14px 8px", cursor: isReserved ? "not-allowed" : "pointer",
                        fontFamily: "Georgia, serif", fontSize: 13, textAlign: "center", transition: "all 0.2s",
                      }}>
                      <div style={{ fontWeight: "bold", marginBottom: 4 }}>{bed.name}</div>
                      <div style={{ fontSize: 11, opacity: 0.7 }}>{isReserved ? "RESERVED" : "AVAILABLE"}</div>
                    </button>
                  );
                })}
              </div>
            )}
            <div style={{ marginTop: 12, color: "#6a5a3a", fontSize: 12, letterSpacing: 1 }}>
              MIN. SPEND: {formatIDR(500000)} per bed
            </div>
          </Section>

          <Section label="Guest Details">
            <div style={{ display: "grid", gap: 12 }}>
              <input name="name" placeholder="Full Name *" value={form.name} onChange={handleChange} style={inputStyle} />
              <input name="phone" placeholder="Phone / WhatsApp *" value={form.phone} onChange={handleChange} style={inputStyle} />
              <input name="email" placeholder="Email Address" value={form.email} onChange={handleChange} style={inputStyle} />
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <label style={{ color: "#a09070", fontSize: 13, minWidth: 80 }}>Guests</label>
                <input type="number" name="guests" value={form.guests} min={1} max={20}
                  onChange={handleChange} style={{ ...inputStyle, width: 80, textAlign: "center" }} />
              </div>
              <textarea name="notes" placeholder="Special requests or notes..." value={form.notes}
                onChange={handleChange} rows={3} style={{ ...inputStyle, resize: "vertical" }} />
            </div>
          </Section>

          <button onClick={handleSubmit}
            disabled={!form.name || !form.phone || !form.date || !form.bedId || submitting}
            style={{
              width: "100%",
              background: (!form.name || !form.phone || !form.date || !form.bedId || submitting) ? "#2a2015" : "#b8860b",
              color: (!form.name || !form.phone || !form.date || !form.bedId || submitting) ? "#4a3a20" : "#0d0b07",
              border: "none", padding: "18px", fontSize: 13, letterSpacing: 4,
              fontFamily: "Georgia, serif",
              cursor: (!form.name || !form.phone || !form.date || !form.bedId || submitting) ? "not-allowed" : "pointer",
              transition: "all 0.2s", marginTop: 8,
            }}>
            {submitting ? "CONFIRMING..." : "CONFIRM RESERVATION"}
          </button>
        </div>
      )}

      {/* Admin */}
      {view === "admin" && (
        <div style={{ maxWidth: 800, margin: "40px auto", padding: "0 24px 60px" }}>
          {!adminUnlocked ? (
            <div style={{ textAlign: "center", paddingTop: 60 }}>
              <div style={{ fontSize: 13, letterSpacing: 4, color: "#b8860b", marginBottom: 24 }}>ADMIN ACCESS</div>
              <input type="password" placeholder="Enter PIN" value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdminLogin()}
                style={{ ...inputStyle, textAlign: "center", maxWidth: 200, display: "block", margin: "0 auto 16px" }} />
              {pinError && <div style={{ color: "#c0392b", fontSize: 13, marginBottom: 12 }}>Incorrect PIN</div>}
              <button onClick={handleAdminLogin} style={{
                background: "#b8860b", color: "#0d0b07", border: "none",
                padding: "12px 32px", cursor: "pointer", fontFamily: "Georgia, serif", fontSize: 13, letterSpacing: 3,
              }}>UNLOCK</button>
              <div style={{ color: "#4a3a20", fontSize: 11, marginTop: 16 }}>Default PIN: 1234</div>
            </div>
          ) : (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                <div>
                  <div style={{ fontSize: 11, letterSpacing: 5, color: "#b8860b" }}>ADMIN PANEL</div>
                  <div style={{ fontSize: 24, color: "#f0e0b0", marginTop: 4 }}>All Reservations</div>
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <button onClick={fetchReservations} style={{
                    background: "none", border: "1px solid #3a2f1e", color: "#b8860b",
                    padding: "8px 16px", cursor: "pointer", fontSize: 11, letterSpacing: 2, fontFamily: "Georgia, serif",
                  }}>↻ REFRESH</button>
                  <div style={{ background: "#1a2e1a", border: "1px solid #2d6a2d", padding: "10px 20px", color: "#4caf50", fontSize: 13 }}>
                    {reservations.length} Total
                  </div>
                </div>
              </div>

              {loading ? (
                <div style={{ textAlign: "center", color: "#6a5a3a", padding: "60px 0" }}>Loading...</div>
              ) : reservations.length === 0 ? (
                <div style={{ textAlign: "center", color: "#4a3a20", padding: "60px 0", fontSize: 15 }}>No reservations yet</div>
              ) : (
                <div style={{ display: "grid", gap: 12 }}>
                  {reservations.map((r) => {
                    const { isJazzNight } = getDayInfo(r.date);
                    return (
                      <div key={r.id} style={{
                        background: "#13100a", border: "1px solid #2a2018",
                        padding: "20px 24px", display: "flex",
                        justifyContent: "space-between", alignItems: "flex-start", gap: 16,
                      }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
                            <span style={{ color: "#f0e0b0", fontWeight: "bold", fontSize: 16 }}>{r.name}</span>
                            <span style={{ background: "#2a1a00", border: "1px solid #b8860b", color: "#b8860b", fontSize: 10, letterSpacing: 2, padding: "2px 8px" }}>
                              {r.bed_name}
                            </span>
                            {isJazzNight && <span style={{ color: "#b8860b", fontSize: 11 }}>🎷 Jazz Night</span>}
                          </div>
                          <div style={{ color: "#a09070", fontSize: 13, marginBottom: 4 }}>
                            {new Date(r.date + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                          </div>
                          <div style={{ color: "#6a5a3a", fontSize: 12, display: "flex", gap: 16, flexWrap: "wrap" }}>
                            <span>📱 {r.phone}</span>
                            {r.email && <span>✉ {r.email}</span>}
                            <span>👥 {r.guests} guests</span>
                          </div>
                          {r.notes && <div style={{ color: "#6a5a3a", fontSize: 12, marginTop: 6, fontStyle: "italic" }}>"{r.notes}"</div>}
                        </div>
                        <button onClick={() => cancelReservation(r.id)} style={{
                          background: "none", border: "1px solid #5a2020", color: "#c0392b",
                          padding: "6px 14px", cursor: "pointer", fontSize: 11, letterSpacing: 2,
                          fontFamily: "Georgia, serif", whiteSpace: "nowrap",
                        }}>CANCEL</button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div style={{ borderTop: "1px solid #2a1f10", textAlign: "center", padding: "24px", color: "#3a2f1e", fontSize: 11, letterSpacing: 3 }}>
        MANNA EATERY · BALI · 🎷 JAZZ NIGHTS EVERY FRIDAY
      </div>
    </div>
  );
}

function Section({ label, children }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{
        fontSize: 10, letterSpacing: 4, color: "#b8860b", textTransform: "uppercase",
        marginBottom: 12, paddingBottom: 8, borderBottom: "1px solid #2a1f10",
      }}>{label}</div>
      {children}
    </div>
  );
}

const inputStyle = {
  width: "100%", background: "#13100a", border: "1px solid #3a2f1e",
  color: "#e8dcc8", padding: "12px 14px", fontSize: 14,
  fontFamily: "Georgia, serif", outline: "none", boxSizing: "border-box",
};
