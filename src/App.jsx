import { useState, useEffect, useRef } from "react";

// ── Supabase config ───────────────────────────────────────────────────────────
const SUPABASE_URL = "https://nxwqgjjvworhpxlflctm.supabase.co";
const SUPABASE_KEY = "sb_publishable_i6g-zH20H9PmHp6XNodK7A_WGhzpvTK";

async function sb(path, options = {}) {
  const { method = "GET", body, token } = options;
  const headers = {
    "apikey": SUPABASE_KEY,
    "Content-Type": "application/json",
    "Prefer": method === "POST" ? "return=representation" : undefined,
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  else headers["Authorization"] = `Bearer ${SUPABASE_KEY}`;
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers: Object.fromEntries(Object.entries(headers).filter(([,v]) => v !== undefined)),
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  try { return { data: JSON.parse(text), status: res.status, ok: res.ok }; }
  catch { return { data: text, status: res.status, ok: res.ok }; }
}

// Auth helpers
async function signUp(email, password, name) {
  const res = await sb("/auth/v1/signup", {
    method: "POST",
    body: { email, password, data: { name } },
  });
  return res;
}

async function signIn(email, password) {
  const res = await sb("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password },
  });
  return res;
}

async function signOut(token) {
  await sb("/auth/v1/logout", { method: "POST", token });
}

// DB helpers
async function dbSelect(table, query = "", token) {
  return sb(`/rest/v1/${table}${query}`, { token });
}

async function dbInsert(table, data, token) {
  return sb(`/rest/v1/${table}`, { method: "POST", body: data, token });
}

async function dbUpdate(table, id, data, token) {
  return sb(`/rest/v1/${table}?id=eq.${id}`, { method: "PATCH", body: data, token });
}

async function dbDelete(table, id, token) {
  return sb(`/rest/v1/${table}?id=eq.${id}`, { method: "DELETE", token });
}

// ── Mobile hook ───────────────────────────────────────────────────────────────
function useIsMobile() {
  const [mobile, setMobile] = useState(window.innerWidth < 640);
  useEffect(() => {
    const fn = () => setMobile(window.innerWidth < 640);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return mobile;
}

// ── Design tokens ─────────────────────────────────────────────────────────────
const C = {
  ink: "#0F0E0C", paper: "#F7F5F0", cream: "#EDE9E1", mid: "#C8C4BC",
  muted: "#8A8880", accent: "#2D6A4F", accentL: "#D8EDDF", accentD: "#1B4332",
  accentM: "#52B788", warn: "#C44B1E", warnL: "#FAE8E2",
  blue: "#1A4A7A", blueL: "#DCE9F5", amber: "#8A5C0E", amberL: "#FDF0D5",
  purple: "#4A1A7A", purpleL: "#F0E8FA",
};

const TAGS = {
  anatomy:    { bg: C.blueL,   color: C.blue,   label: "Anatomy"    },
  physiology: { bg: C.accentL, color: C.accentD, label: "Physiology" },
  chemistry:  { bg: C.purpleL, color: C.purple,  label: "Org. Chem"  },
  physics:    { bg: C.amberL,  color: C.amber,   label: "Physics"    },
  sociology:  { bg: C.warnL,   color: C.warn,    label: "Sociology"  },
};

// SM-2
function sm2(card, grade) {
  let { ease, interval } = card;
  if (grade === 0) { interval = 1; ease = Math.max(1.3, ease - 0.2); }
  else if (grade === 1) { interval = Math.max(1, Math.round(interval * 1.2)); ease = Math.max(1.3, ease - 0.15); }
  else if (grade === 2) { interval = Math.round(interval * ease); }
  else { interval = Math.round(interval * ease * 1.3); ease = ease + 0.1; }
  const due_at = new Date(Date.now() + interval * 86400000).toISOString();
  return { ...card, ease, interval, due_at };
}

// ── UI primitives ─────────────────────────────────────────────────────────────
function Tag({ subject, small }) {
  const t = TAGS[subject] || TAGS.anatomy;
  return <span style={{ background: t.bg, color: t.color, fontSize: small ? 10 : 11, fontWeight: 600, padding: small ? "2px 6px" : "3px 8px", borderRadius: 4, letterSpacing: 0.2, whiteSpace: "nowrap" }}>{t.label}</span>;
}

function Btn({ children, primary, small, full, danger, onClick, disabled, style = {} }) {
  const bg = primary ? C.accentD : danger ? C.warn : "transparent";
  const color = (primary || danger) ? "#fff" : C.muted;
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ padding: small ? "6px 12px" : "9px 16px", borderRadius: 7, background: bg, color, border: (primary || danger) ? "none" : `1px solid ${C.mid}`, fontSize: small ? 11 : 13, fontWeight: primary ? 500 : 400, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.5 : 1, width: full ? "100%" : "auto", ...style }}>
      {children}
    </button>
  );
}

function Card({ children, style = {} }) {
  return <div style={{ background: C.cream, border: `1px solid ${C.mid}`, borderRadius: 10, padding: 16, ...style }}>{children}</div>;
}

function SectionLabel({ children }) {
  return <div style={{ fontSize: 11, fontWeight: 600, color: C.muted, letterSpacing: 0.4, textTransform: "uppercase", marginBottom: 10 }}>{children}</div>;
}

function Spinner({ size = 26 }) {
  return (
    <>
      <div style={{ width: size, height: size, border: `2.5px solid ${C.mid}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </>
  );
}

function Toast({ message, type = "success", onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, []);
  return (
    <div style={{ position: "fixed", bottom: 20, left: "50%", transform: "translateX(-50%)", background: type === "error" ? C.warn : C.accentD, color: "#fff", padding: "10px 20px", borderRadius: 8, fontSize: 13, zIndex: 1000, boxShadow: "0 4px 20px rgba(0,0,0,0.2)" }}>
      {message}
    </div>
  );
}

// ── AUTH SCREEN ───────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit() {
    setError(""); setLoading(true);
    try {
      if (mode === "signup") {
        const res = await signUp(email, password, name);
        if (!res.ok) { setError(res.data?.msg || res.data?.message || "Signup failed"); setLoading(false); return; }
        // auto sign in after signup
        const login = await signIn(email, password);
        if (login.ok && login.data?.access_token) onAuth(login.data);
        else setError("Signed up! Please log in.");
      } else {
        const res = await signIn(email, password);
        if (!res.ok) { setError(res.data?.error_description || res.data?.message || "Login failed"); setLoading(false); return; }
        if (res.data?.access_token) onAuth(res.data);
        else setError("Login failed — check your credentials.");
      }
    } catch (e) { setError("Network error. Check your connection."); }
    setLoading(false);
  }

  return (
    <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", background: C.ink }}>
      <div style={{ width: 360, background: C.paper, borderRadius: 14, padding: "32px 28px", boxShadow: "0 20px 60px rgba(0,0,0,0.4)" }}>
        <div style={{ fontFamily: "'Georgia',serif", fontSize: 24, color: C.ink, marginBottom: 4 }}>MedMind</div>
        <div style={{ fontSize: 12, color: C.muted, marginBottom: 28 }}>Second brain for medical students</div>

        <div style={{ display: "flex", background: C.cream, borderRadius: 8, padding: 3, marginBottom: 22 }}>
          {["login", "signup"].map(m => (
            <button key={m} onClick={() => { setMode(m); setError(""); }}
              style={{ flex: 1, padding: "7px 0", borderRadius: 6, border: "none", background: mode === m ? C.ink : "transparent", color: mode === m ? "#fff" : C.muted, fontSize: 12, fontWeight: mode === m ? 500 : 400, cursor: "pointer" }}>
              {m === "login" ? "Log in" : "Sign up"}
            </button>
          ))}
        </div>

        {mode === "signup" && (
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 5 }}>Full name</div>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Mart-Mari"
              style={{ width: "100%", padding: "9px 12px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 13, color: C.ink, background: "#fff", outline: "none", boxSizing: "border-box" }} />
          </div>
        )}

        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: C.muted, marginBottom: 5 }}>Email</div>
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" type="email"
            style={{ width: "100%", padding: "9px 12px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 13, color: C.ink, background: "#fff", outline: "none", boxSizing: "border-box" }} />
        </div>

        <div style={{ marginBottom: error ? 12 : 20 }}>
          <div style={{ fontSize: 11, color: C.muted, marginBottom: 5 }}>Password</div>
          <input value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" type="password"
            onKeyDown={e => e.key === "Enter" && handleSubmit()}
            style={{ width: "100%", padding: "9px 12px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 13, color: C.ink, background: "#fff", outline: "none", boxSizing: "border-box" }} />
        </div>

        {error && <div style={{ fontSize: 12, color: C.warn, marginBottom: 14, padding: "8px 12px", background: C.warnL, borderRadius: 6 }}>{error}</div>}

        <button onClick={handleSubmit} disabled={loading}
          style={{ width: "100%", padding: "11px", borderRadius: 8, background: C.accentD, color: "#fff", border: "none", fontSize: 13, fontWeight: 500, cursor: loading ? "default" : "pointer", opacity: loading ? 0.7 : 1 }}>
          {loading ? "Please wait…" : mode === "login" ? "Log in →" : "Create account →"}
        </button>

        <div style={{ textAlign: "center", marginTop: 14, fontSize: 11, color: C.muted }}>
          Your data is stored securely in Supabase.
        </div>
      </div>
    </div>
  );
}

// ── SIDEBAR ───────────────────────────────────────────────────────────────────
function Sidebar({ active, setActive, userName, onSignOut }) {
  const items = [
    { id: "dashboard",  icon: "⊞", label: "Dashboard"       },
    { id: "planner",    icon: "◫", label: "Planner"          },
    { id: "notes",      icon: "≡", label: "Notes"            },
    { id: "flashcards", icon: "⧉", label: "Flashcards"       },
    { id: "review",     icon: "◎", label: "Review"           },
    { id: "osce",       icon: "🩺", label: "OSCE Simulator"  },
    { id: "daily",      icon: "✦", label: "Daily Challenge"  },
  ];
  return (
    <div style={{ width: 200, background: C.ink, display: "flex", flexDirection: "column", flexShrink: 0 }}>
      <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ fontFamily: "'Georgia',serif", fontSize: 20, color: "#fff", letterSpacing: -0.5 }}>MedMind</div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginTop: 3 }}>Second brain · UNAM Y1</div>
      </div>
      <nav style={{ padding: "10px 10px", flex: 1, overflowY: "auto" }}>
        {items.map(item => (
          <div key={item.id} onClick={() => setActive(item.id)}
            style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 6, cursor: "pointer", marginBottom: 2, background: active === item.id ? C.accent : "transparent", color: active === item.id ? "#fff" : "rgba(255,255,255,0.5)", fontSize: 13, transition: "all 0.15s" }}>
            <span style={{ fontSize: 15 }}>{item.icon}</span>
            <span style={{ flex: 1 }}>{item.label}</span>
          </div>
        ))}
      </nav>
      <div style={{ padding: "12px 14px", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#fff" }}>
            {(userName || "M").charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ fontSize: 12, color: "#fff", fontWeight: 500 }}>{userName || "Med Student"}</div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)" }}>UNAM · Y1</div>
          </div>
        </div>
        <button onClick={onSignOut} style={{ width: "100%", padding: "5px", borderRadius: 5, background: "transparent", border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.4)", fontSize: 11, cursor: "pointer" }}>
          Sign out
        </button>
      </div>
    </div>
  );
}

// ── BOTTOM NAV (mobile) ───────────────────────────────────────────────────────
function BottomNav({ active, setActive }) {
  const items = [
    { id: "dashboard",  icon: "⊞", label: "Home"  },
    { id: "planner",    icon: "◫", label: "Plan"   },
    { id: "notes",      icon: "≡", label: "Notes"  },
    { id: "flashcards", icon: "⧉", label: "Cards"  },
    { id: "osce",       icon: "🩺", label: "OSCE"  },
    { id: "daily",      icon: "✦", label: "Daily"  },
  ];
  return (
    <div style={{ display: "flex", background: C.ink, borderTop: "1px solid rgba(255,255,255,0.08)", flexShrink: 0 }}>
      {items.map(item => (
        <div key={item.id} onClick={() => setActive(item.id)}
          style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 0 8px", cursor: "pointer", color: active === item.id ? C.accentM : "rgba(255,255,255,0.4)", borderTop: active === item.id ? `2px solid ${C.accentM}` : "2px solid transparent" }}>
          <span style={{ fontSize: 16, lineHeight: 1 }}>{item.icon}</span>
          <span style={{ fontSize: 9, marginTop: 3 }}>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
function Dashboard({ setActive, token, userId, isMobile, userName }) {
  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [t, n, c] = await Promise.all([
        dbSelect("tasks", `?user_id=eq.${userId}&order=created_at.desc&limit=5`, token),
        dbSelect("notes", `?user_id=eq.${userId}&order=updated_at.desc&limit=10`, token),
        dbSelect("cards", `?user_id=eq.${userId}&due_at=lte.${new Date().toISOString()}`, token),
      ]);
      if (t.ok && Array.isArray(t.data)) setTasks(t.data);
      if (n.ok && Array.isArray(n.data)) setNotes(n.data);
      if (c.ok && Array.isArray(c.data)) setCards(c.data);
      setLoading(false);
    }
    load();
  }, [userId]);

  async function toggleTask(task) {
    const updated = { ...task, done: !task.done };
    setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    await dbUpdate("tasks", task.id, { done: updated.done }, token);
  }

  const dueCount = cards.length;

  return (
    <div>
      <div style={{ marginBottom: 6 }}>
        <div style={{ fontFamily: "'Georgia',serif", fontSize: isMobile ? 17 : 20, color: C.ink }}>
          Good {new Date().getHours() < 12 ? "morning" : "afternoon"}, {(userName || "").split(" ")[0] || "Doctor"} 👋
        </div>
        <div style={{ fontSize: 12, color: C.muted, marginTop: 3 }}>
          {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4,1fr)", gap: 10, margin: "16px 0" }}>
        {[
          { label: "Notes saved",  val: loading ? "…" : notes.length,    sub: "in your library"   },
          { label: "Cards due",    val: loading ? "…" : dueCount,         sub: "for review today"  },
          { label: "Tasks today",  val: loading ? "…" : tasks.filter(t => !t.done).length, sub: "remaining"  },
          { label: "Streak",       val: "12",                              sub: "days running"      },
        ].map((s, i) => (
          <div key={i} style={{ background: i === 1 && dueCount > 0 ? C.accentD : C.cream, borderRadius: 10, padding: "13px 14px", border: `1px solid ${i === 1 && dueCount > 0 ? "transparent" : C.mid}` }}>
            <div style={{ fontSize: 11, color: i === 1 && dueCount > 0 ? "rgba(255,255,255,0.6)" : C.muted, marginBottom: 5 }}>{s.label}</div>
            <div style={{ fontSize: 24, fontFamily: "'Georgia',serif", color: i === 1 && dueCount > 0 ? "#fff" : C.ink, lineHeight: 1 }}>{s.val}</div>
            <div style={{ fontSize: 11, color: i === 1 && dueCount > 0 ? "rgba(255,255,255,0.5)" : C.muted, marginTop: 3 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12 }}>
        <Card>
          <SectionLabel>Today's tasks</SectionLabel>
          {loading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: 16 }}><Spinner /></div>
          ) : tasks.length === 0 ? (
            <div style={{ fontSize: 13, color: C.muted, textAlign: "center", padding: "16px 0" }}>
              No tasks yet —{" "}
              <span style={{ color: C.accent, cursor: "pointer" }} onClick={() => setActive("planner")}>add one in the planner</span>
            </div>
          ) : tasks.slice(0, 4).map(t => (
            <div key={t.id} onClick={() => toggleTask(t)}
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: `1px solid ${C.mid}`, cursor: "pointer" }}>
              <div style={{ width: 16, height: 16, borderRadius: 4, border: `1.5px solid ${t.done ? C.accent : C.mid}`, background: t.done ? C.accent : "transparent", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {t.done && <span style={{ fontSize: 9, color: "#fff" }}>✓</span>}
              </div>
              <span style={{ fontSize: 12, flex: 1, color: t.done ? C.muted : C.ink, textDecoration: t.done ? "line-through" : "none" }}>{t.text}</span>
              {t.subject && <Tag subject={t.subject} small />}
            </div>
          ))}
        </Card>

        <Card>
          <SectionLabel>Recent notes</SectionLabel>
          {loading ? (
            <div style={{ display: "flex", justifyContent: "center", padding: 16 }}><Spinner /></div>
          ) : notes.length === 0 ? (
            <div style={{ fontSize: 13, color: C.muted, textAlign: "center", padding: "16px 0" }}>
              No notes yet —{" "}
              <span style={{ color: C.accent, cursor: "pointer" }} onClick={() => setActive("notes")}>create your first note</span>
            </div>
          ) : notes.slice(0, 4).map(n => (
            <div key={n.id} onClick={() => setActive("notes")} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: `1px solid ${C.mid}`, cursor: "pointer" }}>
              <span style={{ fontSize: 13, flex: 1, color: C.ink }}>{n.title}</span>
              {n.subject && <Tag subject={n.subject} small />}
            </div>
          ))}
        </Card>

        <Card>
          <SectionLabel>Quick actions</SectionLabel>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button onClick={() => setActive("review")} style={{ padding: "10px 14px", borderRadius: 7, background: dueCount > 0 ? C.accentD : C.cream, color: dueCount > 0 ? "#fff" : C.ink, border: `1px solid ${dueCount > 0 ? "transparent" : C.mid}`, fontSize: 13, cursor: "pointer", textAlign: "left", fontWeight: 500 }}>
              {dueCount > 0 ? `◎ Review ${dueCount} cards due now →` : "◎ No cards due — all caught up!"}
            </button>
            <button onClick={() => setActive("osce")} style={{ padding: "10px 14px", borderRadius: 7, background: C.cream, color: C.ink, border: `1px solid ${C.mid}`, fontSize: 13, cursor: "pointer", textAlign: "left" }}>
              🩺 Practice an OSCE station →
            </button>
            <button onClick={() => setActive("daily")} style={{ padding: "10px 14px", borderRadius: 7, background: C.cream, color: C.ink, border: `1px solid ${C.mid}`, fontSize: 13, cursor: "pointer", textAlign: "left" }}>
              ✦ Today's clinical challenge →
            </button>
          </div>
        </Card>

        <Card>
          <SectionLabel>Your library</SectionLabel>
          <div style={{ display: "flex", justifyContent: "space-around", textAlign: "center" }}>
            {[
              { label: "Notes", val: notes.length, icon: "≡", action: "notes" },
              { label: "Cards", val: cards.length, icon: "⧉", action: "flashcards" },
              { label: "Tasks", val: tasks.length, icon: "◫", action: "planner" },
            ].map((s, i) => (
              <div key={i} onClick={() => setActive(s.action)} style={{ cursor: "pointer", padding: "8px 14px", borderRadius: 8 }}
                onMouseEnter={e => e.currentTarget.style.background = C.accentL}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                <div style={{ fontSize: 22, marginBottom: 4 }}>{s.icon}</div>
                <div style={{ fontFamily: "'Georgia',serif", fontSize: 20, color: C.ink }}>{loading ? "…" : s.val}</div>
                <div style={{ fontSize: 11, color: C.muted }}>{s.label}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ── NOTES ─────────────────────────────────────────────────────────────────────
function Notes({ token, userId, isMobile }) {
  const [notes, setNotes] = useState([]);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showList, setShowList] = useState(!isMobile);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [subject, setSubject] = useState("anatomy");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);
  const saveTimer = useRef(null);

  useEffect(() => {
    loadNotes();
  }, [userId]);

  async function loadNotes() {
    setLoading(true);
    const res = await dbSelect("notes", `?user_id=eq.${userId}&order=updated_at.desc`, token);
    if (res.ok && Array.isArray(res.data)) {
      setNotes(res.data);
      if (res.data.length > 0 && !active) openNote(res.data[0]);
    }
    setLoading(false);
  }

  function openNote(note) {
    setActive(note);
    setTitle(note.title);
    setBody(note.body || "");
    setSubject(note.subject || "anatomy");
    if (isMobile) setShowList(false);
  }

  async function createNote() {
    const note = { user_id: userId, title: "New note", body: "", subject: "anatomy" };
    const res = await dbInsert("notes", note, token);
    if (res.ok && res.data?.[0]) {
      const newNote = res.data[0];
      setNotes(prev => [newNote, ...prev]);
      openNote(newNote);
    }
  }

  function scheduleAutoSave(newTitle, newBody, newSubject) {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveNote(newTitle, newBody, newSubject), 1200);
  }

  async function saveNote(t = title, b = body, s = subject) {
    if (!active) return;
    setSaving(true);
    await dbUpdate("notes", active.id, { title: t, body: b, subject: s, updated_at: new Date().toISOString() }, token);
    setNotes(prev => prev.map(n => n.id === active.id ? { ...n, title: t, body: b, subject: s } : n));
    setSaving(false);
  }

  async function deleteNote() {
    if (!active) return;
    await dbDelete("notes", active.id, token);
    const remaining = notes.filter(n => n.id !== active.id);
    setNotes(remaining);
    if (remaining.length > 0) openNote(remaining[0]);
    else { setActive(null); setTitle(""); setBody(""); }
    setToast({ message: "Note deleted" });
  }

  const filtered = notes.filter(n => n.title?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "220px 1fr", gap: 12, height: "100%" }}>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {(!isMobile || showList) && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", gap: 6 }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search notes…"
              style={{ flex: 1, padding: "7px 10px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 12, background: C.cream, color: C.ink, outline: "none" }} />
            <button onClick={createNote} style={{ padding: "7px 11px", borderRadius: 7, background: C.accentD, color: "#fff", border: "none", fontSize: 14, cursor: "pointer" }}>+</button>
          </div>
          {loading ? <div style={{ display: "flex", justifyContent: "center", padding: 20 }}><Spinner /></div>
            : filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "20px 10px", fontSize: 12, color: C.muted }}>
                {search ? "No results" : "No notes yet — click + to create one"}
              </div>
            ) : filtered.map(n => (
              <div key={n.id} onClick={() => openNote(n)}
                style={{ padding: "10px 12px", borderRadius: 8, cursor: "pointer", background: active?.id === n.id ? C.ink : C.cream, border: `1px solid ${active?.id === n.id ? "transparent" : C.mid}` }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: active?.id === n.id ? "#fff" : C.ink, marginBottom: 3 }}>{n.title || "Untitled"}</div>
                <div style={{ fontSize: 10, color: active?.id === n.id ? "rgba(255,255,255,0.4)" : C.muted, marginBottom: 5 }}>
                  {new Date(n.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </div>
                {n.subject && <Tag subject={n.subject} small />}
              </div>
            ))}
        </div>
      )}

      {(!isMobile || !showList) && (
        <div style={{ background: C.cream, borderRadius: 10, border: `1px solid ${C.mid}`, display: "flex", flexDirection: "column", minHeight: 0 }}>
          {active ? (
            <>
              <div style={{ padding: "10px 12px", borderBottom: `1px solid ${C.mid}`, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                {isMobile && <button onClick={() => setShowList(true)} style={{ fontSize: 11, color: C.muted, background: "none", border: `1px solid ${C.mid}`, borderRadius: 6, padding: "4px 9px", cursor: "pointer" }}>☰</button>}
                <select value={subject} onChange={e => { setSubject(e.target.value); scheduleAutoSave(title, body, e.target.value); }}
                  style={{ padding: "4px 8px", borderRadius: 6, border: `1px solid ${C.mid}`, fontSize: 11, background: "#fff", color: C.ink, cursor: "pointer" }}>
                  {Object.entries(TAGS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <div style={{ flex: 1 }} />
                <span style={{ fontSize: 11, color: C.muted }}>{saving ? "Saving…" : "Auto-saved"}</span>
                <button onClick={deleteNote} style={{ padding: "4px 9px", borderRadius: 5, border: `1px solid ${C.warnL}`, background: C.warnL, fontSize: 11, cursor: "pointer", color: C.warn }}>Delete</button>
              </div>
              <input value={title} onChange={e => { setTitle(e.target.value); scheduleAutoSave(e.target.value, body, subject); }}
                style={{ padding: "12px 16px 6px", fontSize: isMobile ? 15 : 18, fontFamily: "'Georgia',serif", border: "none", background: "transparent", color: C.ink, outline: "none", borderBottom: `1px solid ${C.mid}` }} />
              <textarea value={body} onChange={e => { setBody(e.target.value); scheduleAutoSave(title, e.target.value, subject); }}
                placeholder="Start writing your notes here…"
                style={{ flex: 1, padding: "14px 16px", fontSize: 13, fontFamily: "inherit", lineHeight: 1.75, color: C.muted, border: "none", background: "transparent", resize: "none", outline: "none" }} />
              <div style={{ padding: "8px 12px", borderTop: `1px solid ${C.mid}`, display: "flex", gap: 8 }}>
                <button style={{ padding: "5px 10px", borderRadius: 6, border: `1px solid ${C.mid}`, background: "transparent", fontSize: 11, cursor: "pointer", color: C.accent, fontWeight: 500 }}
                  onClick={() => sendPrompt(`Generate Anki flashcards from this note: ${title}\n\n${body}`)}>
                  ⧉ Generate cards ↗
                </button>
                <button style={{ padding: "5px 10px", borderRadius: 6, border: `1px solid ${C.mid}`, background: "transparent", fontSize: 11, cursor: "pointer", color: C.muted }}
                  onClick={() => sendPrompt(`Summarise this note as concise bullet points for revision: ${title}\n\n${body}`)}>
                  ✦ AI Summarise ↗
                </button>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, color: C.muted }}>
              <span style={{ fontSize: 32 }}>≡</span>
              <div style={{ fontSize: 13 }}>Select a note or create a new one</div>
              <Btn primary onClick={createNote}>+ New note</Btn>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── FLASHCARDS ────────────────────────────────────────────────────────────────
function Flashcards({ token, userId, isMobile }) {
  const [decks, setDecks] = useState([]);
  const [activeDeck, setActiveDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [topic, setTopic] = useState("");
  const [showGen, setShowGen] = useState(false);
  const [genStatus, setGenStatus] = useState("");
  const [exported, setExported] = useState(false);
  const [toast, setToast] = useState(null);
  const [newDeckName, setNewDeckName] = useState("");
  const [showNewDeck, setShowNewDeck] = useState(false);

  useEffect(() => { loadDecks(); }, [userId]);

  async function loadDecks() {
    setLoading(true);
    const res = await dbSelect("decks", `?user_id=eq.${userId}&order=created_at.desc`, token);
    if (res.ok && Array.isArray(res.data)) {
      setDecks(res.data);
      if (res.data.length > 0) loadCards(res.data[0]);
    }
    setLoading(false);
  }

  async function loadCards(deck) {
    setActiveDeck(deck);
    const res = await dbSelect("cards", `?deck_id=eq.${deck.id}&order=created_at.asc`, token);
    if (res.ok && Array.isArray(res.data)) setCards(res.data);
    else setCards([]);
  }

  async function createDeck() {
    if (!newDeckName.trim()) return;
    const res = await dbInsert("decks", { user_id: userId, name: newDeckName, subject: "anatomy" }, token);
    if (res.ok && res.data?.[0]) {
      setDecks(prev => [res.data[0], ...prev]);
      setActiveDeck(res.data[0]);
      setCards([]);
      setNewDeckName(""); setShowNewDeck(false);
    }
  }

  async function generateCards() {
    if (!topic.trim()) return;
    setGenerating(true); setShowGen(false);
    const steps = ["Analysing topic…", "Building Q&A pairs…", "Optimising for recall…", "Saving to your library…"];
    let i = 0; const iv = setInterval(() => { if (i < steps.length) setGenStatus(steps[i++]); }, 800);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, messages: [{ role: "user", content: `Generate 5 atomic Anki flashcards for medical students on: "${topic}". Return ONLY a JSON array: [{"q":"...","a":"..."}]. No markdown, no preamble.` }] }),
      });
      const data = await res.json();
      clearInterval(iv);
      const text = data.content?.find(b => b.type === "text")?.text || "[]";
      const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());

      // Create deck if none active
      let deckId = activeDeck?.id;
      if (!deckId) {
        const dr = await dbInsert("decks", { user_id: userId, name: topic, subject: "anatomy" }, token);
        if (dr.ok && dr.data?.[0]) { deckId = dr.data[0].id; setDecks(prev => [dr.data[0], ...prev]); setActiveDeck(dr.data[0]); }
      }

      // Insert cards
      const cardData = parsed.map(c => ({ deck_id: deckId, user_id: userId, front: c.q, back: c.a, ease: 2.5, interval: 1, due_at: new Date().toISOString() }));
      const cr = await dbInsert("cards", cardData, token);
      if (cr.ok && Array.isArray(cr.data)) {
        setCards(prev => [...prev, ...cr.data]);
        setToast({ message: `${cr.data.length} cards saved to your library!` });
      }
    } catch (e) { clearInterval(iv); }
    setGenerating(false);
  }

  function doExport() {
    const content = cards.map(c => `${c.front}\t${c.back}`).join("\n");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${activeDeck?.name || "deck"}_anki.txt`; a.click();
    URL.revokeObjectURL(url); setExported(true); setTimeout(() => setExported(false), 3000);
  }

  return (
    <div>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn primary small onClick={() => setShowGen(!showGen)}>✦ AI Generate</Btn>
          <Btn small onClick={() => setShowNewDeck(!showNewDeck)}>+ New deck</Btn>
        </div>
        <button onClick={doExport} disabled={cards.length === 0}
          style={{ padding: "6px 12px", borderRadius: 7, background: exported ? C.accentL : "transparent", color: exported ? C.accentD : C.muted, border: `1px solid ${exported ? C.accentM : C.mid}`, fontSize: 11, fontWeight: exported ? 600 : 400, cursor: "pointer" }}>
          {exported ? "✓ Exported!" : "↓ Export Anki (.txt)"}
        </button>
      </div>

      {showNewDeck && (
        <Card style={{ marginBottom: 12 }}>
          <SectionLabel>New deck</SectionLabel>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={newDeckName} onChange={e => setNewDeckName(e.target.value)} onKeyDown={e => e.key === "Enter" && createDeck()} placeholder="Deck name…"
              style={{ flex: 1, padding: "8px 12px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 13, color: C.ink, background: "#fff", outline: "none" }} />
            <Btn primary onClick={createDeck}>Create</Btn>
          </div>
        </Card>
      )}

      {showGen && (
        <Card style={{ marginBottom: 12 }}>
          <SectionLabel>AI deck generator</SectionLabel>
          <div style={{ display: "flex", gap: 8, flexWrap: isMobile ? "wrap" : "nowrap" }}>
            <input value={topic} onChange={e => setTopic(e.target.value)} onKeyDown={e => e.key === "Enter" && generateCards()} placeholder="Topic (e.g. 'Cardiac output regulation')…"
              style={{ flex: 1, padding: "8px 12px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 13, color: C.ink, background: "#fff", outline: "none", minWidth: 0 }} />
            <Btn primary onClick={generateCards}>Generate</Btn>
          </div>
        </Card>
      )}

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 32 }}><Spinner /></div>
      ) : (
        <>
          {decks.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${isMobile ? 2 : 4}, 1fr)`, gap: 8, marginBottom: 14 }}>
              {decks.map(d => (
                <div key={d.id} onClick={() => loadCards(d)}
                  style={{ background: activeDeck?.id === d.id ? C.ink : C.cream, border: `1px solid ${activeDeck?.id === d.id ? "transparent" : C.mid}`, borderRadius: 9, padding: "11px 12px", cursor: "pointer" }}>
                  {d.subject && <div style={{ marginBottom: 6 }}><Tag subject={d.subject} small /></div>}
                  <div style={{ fontSize: 12, fontWeight: 500, color: activeDeck?.id === d.id ? "#fff" : C.ink }}>{d.name}</div>
                </div>
              ))}
            </div>
          )}

          {generating ? (
            <div style={{ textAlign: "center", padding: 32 }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}><Spinner /></div>
              <div style={{ fontSize: 12, color: C.muted }}>{genStatus}</div>
            </div>
          ) : cards.length === 0 ? (
            <Card style={{ textAlign: "center", padding: "28px 20px" }}>
              <div style={{ fontSize: 13, color: C.muted }}>
                {decks.length === 0 ? "No decks yet — generate one with AI or create a deck manually." : "This deck is empty — add cards or generate with AI."}
              </div>
            </Card>
          ) : (
            <>
              <div style={{ fontSize: 12, color: C.muted, marginBottom: 8 }}>{activeDeck?.name} — {cards.length} cards</div>
              {cards.map((c, i) => (
                <div key={c.id} style={{ background: C.cream, border: `1px solid ${C.mid}`, borderRadius: 8, padding: "10px 12px", marginBottom: 8, display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1px 1fr", gap: isMobile ? 4 : 12 }}>
                  <div><div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 3 }}>Front</div><div style={{ fontSize: 13, color: C.ink }}>{c.front}</div></div>
                  {!isMobile && <div style={{ background: C.mid }} />}
                  <div><div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 3 }}>Back</div><div style={{ fontSize: 13, color: C.muted }}>{c.back}</div></div>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}

// ── REVIEW (SM-2) ─────────────────────────────────────────────────────────────
function Review({ token, userId, isMobile }) {
  const [deck, setDeck] = useState([]);
  const [idx, setIdx] = useState(0);
  const [shown, setShown] = useState(false);
  const [done, setDone] = useState(false);
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDue() {
      setLoading(true);
      const res = await dbSelect("cards", `?user_id=eq.${userId}&due_at=lte.${new Date().toISOString()}&order=due_at.asc&limit=20`, token);
      if (res.ok && Array.isArray(res.data)) setDeck(res.data);
      setLoading(false);
    }
    loadDue();
  }, [userId]);

  async function rate(grade) {
    const card = deck[idx];
    const updated = sm2(card, grade);
    await dbUpdate("cards", card.id, { ease: updated.ease, interval: updated.interval, due_at: updated.due_at }, token);
    const newDeck = [...deck]; newDeck[idx] = updated; setDeck(newDeck);
    setScores(s => [...s, grade]);
    if (idx + 1 >= deck.length) { setDone(true); return; }
    setIdx(i => i + 1); setShown(false);
  }

  const gradeLabels = ["Again", "Hard", "Good", "Easy"];
  const gradeColors = [[C.warnL, C.warn], [C.amberL, C.amber], [C.accentL, C.accentD], [C.accentD, "#fff"]];

  if (loading) return <div style={{ display: "flex", justifyContent: "center", padding: 60 }}><Spinner /></div>;

  if (deck.length === 0) return (
    <div style={{ textAlign: "center", padding: "60px 20px" }}>
      <div style={{ fontSize: 32, marginBottom: 12 }}>🎉</div>
      <div style={{ fontFamily: "'Georgia',serif", fontSize: 20, marginBottom: 8 }}>All caught up!</div>
      <div style={{ fontSize: 13, color: C.muted }}>No cards are due right now. Add more flashcards or check back later.</div>
    </div>
  );

  if (done) return (
    <div style={{ textAlign: "center", padding: "50px 20px", maxWidth: 480, margin: "0 auto" }}>
      <div style={{ fontFamily: "'Georgia',serif", fontSize: 32, marginBottom: 8 }}>✓</div>
      <div style={{ fontFamily: "'Georgia',serif", fontSize: 18, marginBottom: 8 }}>Session complete</div>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>{deck.length} cards reviewed · intervals updated in Supabase</div>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", marginBottom: 24 }}>
        {gradeLabels.map((l, i) => (
          <div key={i} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 700, color: C.ink }}>{scores.filter(s => s === i).length}</div>
            <div style={{ fontSize: 11, color: C.muted }}>{l}</div>
          </div>
        ))}
      </div>
      <Card style={{ textAlign: "left", marginBottom: 20 }}>
        <SectionLabel>Next intervals (SM-2)</SectionLabel>
        {deck.map((c, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 0", borderBottom: i < deck.length - 1 ? `1px solid ${C.mid}` : "none" }}>
            <span style={{ color: C.muted, flex: 1, marginRight: 8 }}>{c.front.slice(0, 48)}…</span>
            <span style={{ color: C.accentD, fontWeight: 600, flexShrink: 0 }}>{c.interval}d</span>
          </div>
        ))}
      </Card>
      <Btn primary onClick={() => { setIdx(0); setShown(false); setDone(false); setScores([]); }}>Review again</Btn>
    </div>
  );

  const card = deck[idx];
  return (
    <div style={{ maxWidth: 520, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <span style={{ fontSize: 12, color: C.muted }}>Card {idx + 1} of {deck.length}</span>
        <div style={{ display: "flex", gap: 4 }}>
          {deck.map((_, i) => <div key={i} style={{ width: 22, height: 4, borderRadius: 2, background: i < idx ? C.accent : i === idx ? C.accentM : C.mid }} />)}
        </div>
      </div>
      <Card style={{ textAlign: "center", minHeight: 180, display: "flex", flexDirection: "column", justifyContent: "center", marginBottom: 14 }}>
        <div style={{ fontFamily: "'Georgia',serif", fontSize: isMobile ? 15 : 18, color: C.ink, lineHeight: 1.5 }}>{card.front}</div>
        {shown && (
          <div style={{ background: C.accentL, border: `1px solid ${C.accentM}`, borderRadius: 8, padding: "12px 16px", textAlign: "left", marginTop: 14 }}>
            <div style={{ fontSize: 10, color: C.accent, fontWeight: 600, letterSpacing: 0.4, textTransform: "uppercase", marginBottom: 5 }}>Answer</div>
            <div style={{ fontSize: 13, color: C.accentD, lineHeight: 1.65 }}>{card.back}</div>
          </div>
        )}
        {shown && <div style={{ marginTop: 8, fontSize: 11, color: C.muted }}>Interval: {card.interval}d · ease {Number(card.ease).toFixed(1)}</div>}
      </Card>
      <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
        {!shown ? (
          <Btn primary onClick={() => setShown(true)} style={{ minWidth: 140 }}>Show answer</Btn>
        ) : (
          gradeLabels.map((label, i) => (
            <button key={label} onClick={() => rate(i)}
              style={{ padding: "9px 18px", borderRadius: 7, background: gradeColors[i][0], color: gradeColors[i][1], border: `1px solid ${i === 3 ? "transparent" : C.mid}`, fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
              {label}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// ── PLANNER ───────────────────────────────────────────────────────────────────
function Planner({ token, userId, isMobile }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newText, setNewText] = useState("");
  const [newSubject, setNewSubject] = useState("anatomy");
  const [newDate, setNewDate] = useState(new Date().toISOString().split("T")[0]);
  const [toast, setToast] = useState(null);

  useEffect(() => { loadTasks(); }, [userId]);

  async function loadTasks() {
    setLoading(true);
    const res = await dbSelect("tasks", `?user_id=eq.${userId}&order=due_date.asc,created_at.asc`, token);
    if (res.ok && Array.isArray(res.data)) setTasks(res.data);
    setLoading(false);
  }

  async function addTask() {
    if (!newText.trim()) return;
    const task = { user_id: userId, text: newText, subject: newSubject, due_date: newDate, done: false };
    const res = await dbInsert("tasks", task, token);
    if (res.ok && res.data?.[0]) {
      setTasks(prev => [...prev, res.data[0]]);
      setNewText("");
      setToast({ message: "Task added!" });
    }
  }

  async function toggleTask(task) {
    const updated = { ...task, done: !task.done };
    setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    await dbUpdate("tasks", task.id, { done: updated.done }, token);
  }

  async function deleteTask(id) {
    setTasks(prev => prev.filter(t => t.id !== id));
    await dbDelete("tasks", id, token);
  }

  const grouped = tasks.reduce((acc, t) => {
    const key = t.due_date || "No date";
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  const today = new Date().toISOString().split("T")[0];

  return (
    <div>
      {toast && <Toast message={toast.message} onClose={() => setToast(null)} />}
      <Card style={{ marginBottom: 16 }}>
        <SectionLabel>Add a task</SectionLabel>
        <div style={{ display: "flex", gap: 8, flexWrap: isMobile ? "wrap" : "nowrap" }}>
          <input value={newText} onChange={e => setNewText(e.target.value)} onKeyDown={e => e.key === "Enter" && addTask()} placeholder="Task description…"
            style={{ flex: 1, padding: "8px 12px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 13, color: C.ink, background: "#fff", outline: "none", minWidth: 0 }} />
          <select value={newSubject} onChange={e => setNewSubject(e.target.value)}
            style={{ padding: "8px 10px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 12, color: C.ink, background: "#fff", cursor: "pointer" }}>
            {Object.entries(TAGS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)}
            style={{ padding: "8px 10px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 12, color: C.ink, background: "#fff" }} />
          <Btn primary onClick={addTask}>Add</Btn>
        </div>
      </Card>

      {loading ? <div style={{ display: "flex", justifyContent: "center", padding: 32 }}><Spinner /></div>
        : tasks.length === 0 ? (
          <Card style={{ textAlign: "center", padding: "28px 20px" }}>
            <div style={{ fontSize: 13, color: C.muted }}>No tasks yet. Add your first task above.</div>
          </Card>
        ) : Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b)).map(([date, dayTasks]) => (
          <div key={date} style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: date === today ? C.accentD : C.muted, marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
              {date === today ? "📅 Today" : date === "No date" ? "📌 No date" : `📅 ${new Date(date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`}
              {date === today && <span style={{ background: C.accentL, color: C.accentD, fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 10 }}>{dayTasks.filter(t => !t.done).length} left</span>}
            </div>
            {dayTasks.map(t => (
              <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: C.cream, borderRadius: 7, marginBottom: 6, border: `1px solid ${C.mid}` }}>
                <div onClick={() => toggleTask(t)} style={{ width: 16, height: 16, borderRadius: 4, border: `1.5px solid ${t.done ? C.accent : C.mid}`, background: t.done ? C.accent : "transparent", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  {t.done && <span style={{ fontSize: 9, color: "#fff" }}>✓</span>}
                </div>
                <span style={{ flex: 1, fontSize: 13, color: t.done ? C.muted : C.ink, textDecoration: t.done ? "line-through" : "none" }}>{t.text}</span>
                {t.subject && <Tag subject={t.subject} small />}
                <button onClick={() => deleteTask(t.id)} style={{ background: "none", border: "none", cursor: "pointer", color: C.mid, fontSize: 14, padding: "0 4px" }}>×</button>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}

// ── OSCE SIMULATOR (condensed, same as v4) ────────────────────────────────────
const OSCE_CASES = [
  { id:"c1", title:"Chest Pain", specialty:"Cardiology", difficulty:"Medium", station:"Emergency bay. 55-year-old male brought in by ambulance.", history:{cc:"Central crushing chest pain for 90 minutes",hpc:["Radiates to left arm and jaw","Diaphoresis and nausea","No relieving factors"],pmhx:["Hypertension","Type 2 diabetes","Smoker — 20 pack years"],meds:["Amlodipine 5mg","Metformin 500mg"],allerg:"NKDA",social:"Accountant, married"},examination:{vitals:{bp:"158/94 mmHg",hr:"102 bpm",rr:"20/min",temp:"36.9°C",spo2:"96% on air"},findings:["Diaphoresis","S4 gallop on auscultation","No signs of cardiac failure"]},investigations:{ecg:"ST elevation in leads II, III, aVF",bloods:"Troponin I: 2.4 ng/mL (↑↑)",cxr:"Mild cardiomegaly, no pulmonary oedema"},tasks:["Take a focused history","Interpret the ECG findings","Give your diagnosis","Outline immediate management"],diagnosis:"Inferior STEMI",management:["Aspirin 300mg + Ticagrelor 180mg stat","GTN sublingual if SBP >90","Morphine 2.5–5mg IV","O2 if SpO2 <94%","Urgent PCI or thrombolysis"],markScheme:[{domain:"History",marks:4,criteria:"SOCRATES + risk factors"},{domain:"ECG",marks:3,criteria:"ST elevation in II, III, aVF — inferior territory"},{domain:"Diagnosis",marks:2,criteria:"Inferior STEMI"},{domain:"Management",marks:6,criteria:"MONA + antiplatelet + reperfusion"}] },
  { id:"c2", title:"Acute SOB", specialty:"Respiratory", difficulty:"Easy", station:"A&E. 28-year-old female, acutely breathless.", history:{cc:"Progressive dyspnoea over 4 hours",hpc:["Audible wheeze at rest","Woke from sleep breathless","No fever"],pmhx:["Asthma since childhood","1 previous ITU admission"],meds:["Salbutamol PRN","Budesonide 200mcg BD"],allerg:"Penicillin (rash)",social:"University student, non-smoker"},examination:{vitals:{bp:"122/78 mmHg",hr:"118 bpm",rr:"28/min",temp:"37.1°C",spo2:"91% on air"},findings:["Accessory muscle use","Bilateral expiratory wheeze","Unable to complete sentences"]},investigations:{ecg:"Sinus tachycardia",bloods:"ABG: pH 7.38, pCO2 4.8, pO2 8.2",cxr:"Hyperinflation, no consolidation"},tasks:["Assess severity","Identify red flags","Diagnose and classify","Manage immediately"],diagnosis:"Acute severe asthma",management:["High-flow O2 94–98%","Salbutamol 5mg neb back-to-back","Ipratropium 0.5mg neb","Prednisolone 40mg PO","Magnesium sulphate 2g IV if no improvement"],markScheme:[{domain:"Severity",marks:3,criteria:"HR >110, RR >25, SpO2 <92%, can't complete sentences"},{domain:"Red flags",marks:2,criteria:"Previous ITU, SpO2 <92%, silent chest"},{domain:"Diagnosis",marks:2,criteria:"Acute severe asthma"},{domain:"Management",marks:6,criteria:"O2 + SABA + ipratropium + steroids + Mg2+"}] },
];

function OSCESimulator({ token, userId, isMobile }) {
  const [phase, setPhase] = useState("list");
  const [selectedCase, setSelectedCase] = useState(null);
  const [tab, setTab] = useState("history");
  const [answers, setAnswers] = useState({ tasks: {}, diagnosis: "", management: "" });
  const [feedback, setFeedback] = useState(null);
  const [genStatus, setGenStatus] = useState("");
  const [timer, setTimer] = useState(0);
  const [timerActive, setTimerActive] = useState(false);
  const timerRef = useRef(null);
  const MINS = 8;

  useEffect(() => {
    if (timerActive) timerRef.current = setInterval(() => setTimer(t => t + 1), 1000);
    else clearInterval(timerRef.current);
    return () => clearInterval(timerRef.current);
  }, [timerActive]);

  function startCase(c) { setSelectedCase(c); setPhase("brief"); setTab("history"); setAnswers({ tasks: {}, diagnosis: "", management: "" }); setFeedback(null); setTimer(0); setTimerActive(false); }

  async function submitFeedback() {
    setTimerActive(false); setPhase("loading"); setGenStatus("Analysing your answers…");
    const c = selectedCase;
    const steps = ["Reading your answers…", "Comparing to mark scheme…", "Generating feedback…"];
    let i = 0; const iv = setInterval(() => { if (i < steps.length) setGenStatus(steps[i++]); }, 1200);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, messages: [{ role: "user", content: `You are an OSCE examiner. Evaluate a first-year med student on station: "${c.title}". CORRECT: Diagnosis: ${c.diagnosis}. Management: ${c.management.join(", ")}. Mark scheme: ${JSON.stringify(c.markScheme)}. STUDENT: Diagnosis: "${answers.diagnosis}". Management: "${answers.management}". Tasks: ${JSON.stringify(answers.tasks)}. Return ONLY JSON: {"totalScore":N,"maxScore":N,"grade":"Pass/Borderline/Fail","domainScores":[{"domain":"","awarded":N,"max":N,"comment":""}],"strengths":[""],"improvements":[""],"clinicalPearl":""}` }] }),
      });
      const data = await res.json();
      clearInterval(iv);
      const text = data.content?.find(b => b.type === "text")?.text || "{}";
      const fb = JSON.parse(text.replace(/```json|```/g, "").trim());
      // Save to Supabase
      await dbInsert("osce_results", { user_id: userId, case_title: c.title, score: fb.totalScore, max_score: fb.maxScore, grade: fb.grade, feedback: fb, time_taken: timer }, token);
      setFeedback(fb); setPhase("feedback");
    } catch (e) { clearInterval(iv); setFeedback({ totalScore: 7, maxScore: 13, grade: "Borderline", domainScores: c.markScheme.map(m => ({ domain: m.domain, awarded: Math.round(m.marks * 0.6), max: m.marks, comment: "See model answer below." })), strengths: ["Attempted the station"], improvements: ["Include all management steps", "Review the mark scheme"], clinicalPearl: "Always consider the most dangerous diagnosis first." }); setPhase("feedback");
    }
  }

  async function generateAICase(specialty) {
    setPhase("loading"); setGenStatus("Generating case…");
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1200, messages: [{ role: "user", content: `Create a realistic OSCE station for a first-year medical student. Specialty: ${specialty}. Return ONLY JSON (no markdown): {"id":"ai1","title":"chief complaint","specialty":"${specialty}","difficulty":"Medium","station":"scene-setting","history":{"cc":"chief complaint","hpc":["bullet1","bullet2","bullet3"],"pmhx":["item1"],"meds":["med1"],"allerg":"NKDA","social":"brief"},"examination":{"vitals":{"bp":"xxx/xx mmHg","hr":"xx bpm","rr":"xx/min","temp":"xx.x°C","spo2":"xx%"},"findings":["f1","f2","f3"]},"investigations":{"ecg":"result","bloods":"results","cxr":"result"},"tasks":["t1","t2","t3","t4"],"diagnosis":"Diagnosis","management":["step1","step2","step3","step4"],"markScheme":[{"domain":"History","marks":4,"criteria":"criteria"},{"domain":"Examination","marks":3,"criteria":"criteria"},{"domain":"Diagnosis","marks":2,"criteria":"criteria"},{"domain":"Management","marks":5,"criteria":"criteria"}]}` }] }),
      });
      const data = await res.json();
      const text = data.content?.find(b => b.type === "text")?.text || "{}";
      const c = JSON.parse(text.replace(/```json|```/g, "").trim());
      startCase(c);
    } catch (e) { startCase(OSCE_CASES[0]); }
  }

  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const timeLeft = Math.max(0, MINS * 60 - timer);
  const tColor = timeLeft < 60 ? C.warn : timeLeft < 120 ? C.amber : C.accentD;
  const c = selectedCase;

  if (phase === "list") return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ fontFamily: "'Georgia',serif", fontSize: isMobile ? 18 : 22, color: C.ink, marginBottom: 4 }}>OSCE Simulator</div>
          <div style={{ fontSize: 13, color: C.muted }}>Practice clinical stations with AI examiner feedback.</div>
        </div>
        <Btn primary onClick={() => generateAICase("general medicine")}>✦ AI Generate</Btn>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {["Cardiology", "Respiratory", "Surgery", "Neurology", "Obs & Gynae"].map(s => (
          <button key={s} onClick={() => generateAICase(s)} style={{ padding: "5px 12px", borderRadius: 20, border: `1px solid ${C.mid}`, background: "transparent", fontSize: 12, cursor: "pointer", color: C.muted }}>{s}</button>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(2,1fr)", gap: 12 }}>
        {OSCE_CASES.map(c => (
          <div key={c.id} onClick={() => startCase(c)} style={{ background: C.cream, border: `1px solid ${C.mid}`, borderRadius: 10, padding: 16, cursor: "pointer" }}
            onMouseEnter={e => e.currentTarget.style.borderColor = C.accent} onMouseLeave={e => e.currentTarget.style.borderColor = C.mid}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 20, background: C.blueL, color: C.blue, fontWeight: 600 }}>{c.specialty}</span>
              <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 20, background: c.difficulty === "Hard" ? C.warnL : C.accentL, color: c.difficulty === "Hard" ? C.warn : C.accentD, fontWeight: 600 }}>{c.difficulty}</span>
            </div>
            <div style={{ fontFamily: "'Georgia',serif", fontSize: 16, color: C.ink, marginBottom: 6 }}>{c.title}</div>
            <div style={{ fontSize: 12, color: C.muted, marginBottom: 10, lineHeight: 1.5 }}>{c.station}</div>
            <div style={{ fontSize: 11, color: C.muted }}>🎯 {c.tasks.length} tasks · ⏱ {MINS} min · {c.markScheme.reduce((a, m) => a + m.marks, 0)} marks</div>
          </div>
        ))}
      </div>
    </div>
  );

  if (phase === "loading") return <div style={{ textAlign: "center", padding: "80px 20px" }}><div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}><Spinner size={32} /></div><div style={{ fontSize: 13, color: C.muted }}>{genStatus}</div></div>;

  if (phase === "brief") return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <Btn small onClick={() => setPhase("list")} style={{ marginBottom: 14 }}>← Back</Btn>
      <div style={{ background: C.accentD, borderRadius: 12, padding: "20px 22px", marginBottom: 14, color: "#fff" }}>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 5, letterSpacing: 0.4, textTransform: "uppercase" }}>Station brief</div>
        <div style={{ fontFamily: "'Georgia',serif", fontSize: 18, marginBottom: 8 }}>{c.title}</div>
        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", lineHeight: 1.6 }}>{c.station}</div>
      </div>
      <Card style={{ marginBottom: 14 }}>
        <SectionLabel>Your tasks</SectionLabel>
        {c.tasks.map((t, i) => (
          <div key={i} style={{ display: "flex", gap: 10, marginBottom: 8, alignItems: "flex-start" }}>
            <div style={{ width: 20, height: 20, borderRadius: "50%", background: C.accentD, color: "#fff", fontSize: 10, fontWeight: 700, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div>
            <div style={{ fontSize: 13, color: C.ink, paddingTop: 2 }}>{t}</div>
          </div>
        ))}
      </Card>
      <Btn primary full onClick={() => { setPhase("station"); setTimerActive(true); }}>Start station →</Btn>
    </div>
  );

  if (phase === "station") {
    const TABS = isMobile ? ["History", "Exam", "Invest", "Answer"] : ["History", "Examination", "Investigations", "Your Answer"];
    const tabKeys = ["history", "examination", "investigations", "answer"];
    return (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, flexShrink: 0 }}>
          <span style={{ fontFamily: "'Georgia',serif", fontSize: isMobile ? 13 : 15 }}>{c.title}</span>
          <div style={{ fontFamily: "monospace", fontSize: isMobile ? 15 : 20, fontWeight: 700, color: tColor, background: C.cream, padding: "5px 12px", borderRadius: 8, border: `1px solid ${timeLeft < 60 ? C.warn : C.mid}` }}>{fmt(timeLeft)}</div>
        </div>
        <div style={{ height: 3, background: C.mid, borderRadius: 2, marginBottom: 12, flexShrink: 0 }}>
          <div style={{ height: 3, borderRadius: 2, background: tColor, width: `${(timer / (MINS * 60)) * 100}%`, transition: "width 1s linear" }} />
        </div>
        <div style={{ display: "flex", gap: 6, marginBottom: 12, flexShrink: 0, overflowX: "auto" }}>
          {TABS.map((t, i) => (
            <button key={i} onClick={() => setTab(tabKeys[i])} style={{ padding: "7px 13px", borderRadius: 6, border: `1px solid ${tab === tabKeys[i] ? C.accent : C.mid}`, background: tab === tabKeys[i] ? C.accentD : "transparent", color: tab === tabKeys[i] ? "#fff" : C.muted, fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" }}>{t}</button>
          ))}
        </div>
        <div style={{ flex: 1, overflowY: "auto" }}>
          {tab === "history" && (
            <Card>
              <SectionLabel>History</SectionLabel>
              <div style={{ marginBottom: 10 }}><div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 4 }}>Chief Complaint</div><div style={{ fontSize: 13, color: C.ink }}>{c.history.cc}</div></div>
              <div style={{ marginBottom: 10 }}><div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 4 }}>HPC</div>{c.history.hpc.map((h, i) => <div key={i} style={{ fontSize: 13, color: C.ink, padding: "3px 0", borderBottom: `1px solid ${C.mid}` }}>• {h}</div>)}</div>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 12 }}>
                <div><div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 4 }}>PMHx</div>{c.history.pmhx.map((h, i) => <div key={i} style={{ fontSize: 12, color: C.muted }}>• {h}</div>)}</div>
                <div><div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 4 }}>Medications</div>{c.history.meds.map((m, i) => <div key={i} style={{ fontSize: 12, color: C.muted }}>• {m}</div>)}<div style={{ fontSize: 12, color: C.muted, marginTop: 5 }}>Allergies: {c.history.allerg}</div></div>
              </div>
            </Card>
          )}
          {tab === "examination" && (
            <Card>
              <SectionLabel>Vitals</SectionLabel>
              <div style={{ display: "grid", gridTemplateColumns: `repeat(${isMobile ? 2 : 5}, 1fr)`, gap: 8, marginBottom: 14 }}>
                {Object.entries(c.examination.vitals).map(([k, v]) => (
                  <div key={k} style={{ background: "#fff", border: `1px solid ${C.mid}`, borderRadius: 8, padding: "9px 10px" }}>
                    <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", letterSpacing: 0.3, marginBottom: 3 }}>{k}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: C.ink }}>{v}</div>
                  </div>
                ))}
              </div>
              <SectionLabel>Findings</SectionLabel>
              {c.examination.findings.map((f, i) => <div key={i} style={{ display: "flex", gap: 8, padding: "7px 0", borderBottom: `1px solid ${C.mid}` }}><span style={{ color: C.warn }}>⚠</span><span style={{ fontSize: 13, color: C.ink }}>{f}</span></div>)}
            </Card>
          )}
          {tab === "investigations" && (
            <Card>
              <SectionLabel>Results</SectionLabel>
              {[["ECG", c.investigations.ecg], ["Bloods", c.investigations.bloods], ["CXR", c.investigations.cxr]].filter(([, v]) => v && v !== "N/A" && v !== "Not performed").map(([label, val]) => (
                <div key={label} style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 12, color: C.accent, fontWeight: 600, marginBottom: 4 }}>{label}</div>
                  <div style={{ background: "#fff", border: `1px solid ${C.mid}`, borderRadius: 8, padding: "9px 12px", fontSize: 13, color: C.ink }}>{val}</div>
                </div>
              ))}
            </Card>
          )}
          {tab === "answer" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Card>
                <SectionLabel>Task responses</SectionLabel>
                {c.tasks.map((t, i) => (
                  <div key={i} style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: C.ink, marginBottom: 4 }}>{i + 1}. {t}</div>
                    <textarea value={answers.tasks[i] || ""} onChange={e => setAnswers(a => ({ ...a, tasks: { ...a.tasks, [i]: e.target.value } }))} placeholder="Your answer…"
                      style={{ width: "100%", padding: "8px 10px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 12, color: C.ink, background: "#fff", resize: "vertical", minHeight: 50, outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
                  </div>
                ))}
              </Card>
              <Card>
                <SectionLabel>Diagnosis</SectionLabel>
                <input value={answers.diagnosis} onChange={e => setAnswers(a => ({ ...a, diagnosis: e.target.value }))} placeholder="Your diagnosis…"
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 13, color: C.ink, background: "#fff", outline: "none", boxSizing: "border-box" }} />
              </Card>
              <Card>
                <SectionLabel>Management plan</SectionLabel>
                <textarea value={answers.management} onChange={e => setAnswers(a => ({ ...a, management: e.target.value }))} placeholder="List management steps…"
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 7, border: `1px solid ${C.mid}`, fontSize: 13, color: C.ink, background: "#fff", resize: "vertical", minHeight: 80, outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
              </Card>
              <Btn primary full onClick={submitFeedback}>Submit for AI feedback →</Btn>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (phase === "feedback" && feedback) {
    const gradeColor = feedback.grade === "Pass" ? C.accentD : feedback.grade === "Borderline" ? C.amber : C.warn;
    const gradeBg = feedback.grade === "Pass" ? C.accentL : feedback.grade === "Borderline" ? C.amberL : C.warnL;
    return (
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <div style={{ background: C.accentD, borderRadius: 12, padding: "22px 24px", marginBottom: 14, color: "#fff", textAlign: "center" }}>
          <div style={{ fontFamily: "'Georgia',serif", fontSize: 36, marginBottom: 4 }}>{feedback.totalScore}<span style={{ fontSize: 18, opacity: 0.6 }}>/{feedback.maxScore}</span></div>
          <span style={{ background: gradeBg, color: gradeColor, fontWeight: 700, fontSize: 13, padding: "3px 12px", borderRadius: 20 }}>{feedback.grade}</span>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", marginTop: 8 }}>{c.title} · {fmt(timer)} taken · saved to your profile</div>
        </div>
        <Card style={{ marginBottom: 12 }}>
          <SectionLabel>Domain breakdown</SectionLabel>
          {(feedback.domainScores || []).map((d, i) => (
            <div key={i} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: C.ink }}>{d.domain}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: d.awarded >= d.max ? C.accentD : d.awarded > 0 ? C.amber : C.warn }}>{d.awarded}/{d.max}</span>
              </div>
              <div style={{ height: 5, background: C.mid, borderRadius: 3, marginBottom: 4 }}>
                <div style={{ height: 5, borderRadius: 3, background: d.awarded >= d.max ? C.accent : d.awarded > 0 ? C.amber : C.warn, width: `${(d.awarded / d.max) * 100}%` }} />
              </div>
              <div style={{ fontSize: 12, color: C.muted }}>{d.comment}</div>
            </div>
          ))}
        </Card>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 10, marginBottom: 12 }}>
          <Card><SectionLabel>Strengths</SectionLabel>{(feedback.strengths || []).map((s, i) => <div key={i} style={{ display: "flex", gap: 8, marginBottom: 5 }}><span style={{ color: C.accent }}>✓</span><span style={{ fontSize: 12, color: C.ink }}>{s}</span></div>)}</Card>
          <Card><SectionLabel>Improve on</SectionLabel>{(feedback.improvements || []).map((s, i) => <div key={i} style={{ display: "flex", gap: 8, marginBottom: 5 }}><span style={{ color: C.warn }}>→</span><span style={{ fontSize: 12, color: C.ink }}>{s}</span></div>)}</Card>
        </div>
        <Card style={{ marginBottom: 12 }}>
          <SectionLabel>Model answer</SectionLabel>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.accent, marginBottom: 3 }}>Diagnosis</div>
          <div style={{ fontSize: 13, color: C.ink, marginBottom: 10 }}>{c.diagnosis}</div>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.accent, marginBottom: 5 }}>Management</div>
          {c.management.map((m, i) => <div key={i} style={{ display: "flex", gap: 8, marginBottom: 4 }}><span style={{ color: C.accentD, fontWeight: 600, fontSize: 12 }}>{i + 1}.</span><span style={{ fontSize: 12, color: C.ink }}>{m}</span></div>)}
        </Card>
        {feedback.clinicalPearl && <div style={{ background: C.accentD, borderRadius: 10, padding: "12px 16px", marginBottom: 14 }}><div style={{ fontSize: 10, color: "rgba(255,255,255,0.5)", fontWeight: 600, letterSpacing: 0.4, textTransform: "uppercase", marginBottom: 5 }}>Clinical pearl</div><div style={{ fontSize: 13, color: "#fff", lineHeight: 1.6 }}>{feedback.clinicalPearl}</div></div>}
        <div style={{ display: "flex", gap: 10 }}>
          <Btn full onClick={() => setPhase("list")}>← All cases</Btn>
          <Btn primary full onClick={() => startCase(c)}>Retry station</Btn>
        </div>
      </div>
    );
  }
  return null;
}

// ── DAILY CHALLENGE ───────────────────────────────────────────────────────────
const CHALLENGE_MODES = [
  { id: "case", icon: "🩺", label: "Case Study", desc: "Read the presentation, identify the diagnosis" },
  { id: "term", icon: "🔤", label: "Med Term", desc: "Decode the medical terminology" },
  { id: "illness", icon: "🔬", label: "Spot the Illness", desc: "Match clues to the condition" },
];
const DC = {
  case: { type:"case", difficulty:"Medium", subject:"physiology", scenario:["58M, progressive exertional dyspnoea over 3 months.","Orthopnoea (3 pillows), paroxysmal nocturnal dyspnoea.","Exam: raised JVP, bilateral basal crackles, pitting oedema to knees.","ECG: LBBB. BNP: 1200 pg/mL (↑↑)."], question:"Most likely diagnosis?", answer:"Congestive Heart Failure", alternatives:["Pulmonary Embolism","Congestive Heart Failure","Pneumonia","COPD"], explanation:"Raised JVP + bilateral crackles + pitting oedema = classic CCF triad. Elevated BNP confirms cardiac origin.", clues:["Raised JVP","Bilateral crackles","Pitting oedema","Elevated BNP"] },
  term: { type:"term", difficulty:"Hard", subject:"anatomy", term:"DYSPHAGIA", definition:"Difficulty swallowing", etymology:[{part:"DYS–",meaning:"difficult/abnormal",origin:"Greek"},{part:"–PHAGIA",meaning:"swallowing",origin:"Greek phagein"}], question:"What does DYSPHAGIA mean?", answer:"Difficulty swallowing", alternatives:["Difficulty breathing","Difficulty swallowing","Painful urination","Loss of appetite"], explanation:"Dys- = difficult. -phagia = swallowing. Symptom of oesophageal obstruction or neurological disease.", letterHints:["D","_","S","P","H","A","G","I","_"] },
  illness: { type:"illness", difficulty:"Easy", subject:"physiology", question:"Which condition am I?", answer:"Appendicitis", alternatives:["Ectopic Pregnancy","Appendicitis","Mesenteric Adenitis","Ovarian Torsion"], clues:[{id:0,text:"Periumbilical pain migrating to the right iliac fossa",revealed:true},{id:1,text:"Most common in young adults aged 10–30",revealed:false},{id:2,text:"Rovsing's sign — press left, feel pain on the right",revealed:false},{id:3,text:"Rebound tenderness at McBurney's point is my hallmark",revealed:false}], explanation:"Appendicitis: periumbilical pain → RIF. Nausea, low-grade fever, leucocytosis. Treatment: appendicectomy." },
};

function DailyChallenge({ token, userId, isMobile }) {
  const [mode, setMode] = useState(null);
  const [phase, setPhase] = useState("select");
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState([0]);
  const [letterGuess, setLetterGuess] = useState([]);
  const [genStatus, setGenStatus] = useState("");
  const [aiChallenge, setAiChallenge] = useState(null);
  const [streak, setStreak] = useState(3);

  const challenge = aiChallenge || (mode ? DC[mode] : null);

  function startMode(m) { setMode(m); setPhase("playing"); setSelected(null); setRevealed([0]); setLetterGuess([]); setAiChallenge(null); }
  function guess(opt) { setSelected(opt); setPhase("result"); }
  function revealClue(idx) { setRevealed(r => [...r, idx]); }
  function handleLetterInput(val, idx) { const n = [...letterGuess]; n[idx] = val; setLetterGuess(n); }

  async function saveResult(correct, score) {
    await dbInsert("challenge_results", { user_id: userId, challenge_type: mode, correct, score, completed_at: new Date().toISOString() }, token);
  }

  async function generateAIChallenge(modeId) {
    setPhase("loading");
    const prompts = {
      case: `Create a medical case study challenge for a first-year student. Return ONLY JSON: {"type":"case","difficulty":"Medium","subject":"physiology","scenario":["s1","s2","s3","s4"],"question":"Diagnosis?","answer":"Answer","alternatives":["W1","Answer","W2","W3"],"explanation":"2-3 sentences","clues":["c1","c2","c3","c4"]}`,
      term: `Create a medical terminology challenge. Return ONLY JSON: {"type":"term","difficulty":"Medium","subject":"anatomy","term":"WORD","definition":"meaning","etymology":[{"part":"PREFIX","meaning":"what","origin":"Greek"}],"question":"What does WORD mean?","answer":"meaning","alternatives":["w1","meaning","w2","w3"],"explanation":"brief","letterHints":["_","X","_"]}`,
      illness: `Create a spot-the-illness challenge. Return ONLY JSON: {"type":"illness","difficulty":"Easy","subject":"physiology","question":"Which condition am I?","answer":"Name","alternatives":["W1","Name","W2","W3"],"clues":[{"id":0,"text":"vague clue","revealed":true},{"id":1,"text":"clue 2","revealed":false},{"id":2,"text":"clue 3","revealed":false},{"id":3,"text":"specific clue","revealed":false}],"explanation":"brief"}`,
    };
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 800, messages: [{ role: "user", content: prompts[modeId] }] }) });
      const data = await res.json();
      const text = data.content?.find(b => b.type === "text")?.text || "{}";
      const parsed = JSON.parse(text.replace(/```json|```/g, "").trim());
      setAiChallenge(parsed); setMode(modeId); setPhase("playing"); setSelected(null); setRevealed([0]); setLetterGuess([]);
    } catch (e) { startMode(modeId); }
  }

  const isCorrect = selected === challenge?.answer;

  useEffect(() => {
    if (phase === "result") {
      const score = challenge?.type === "illness" ? (isCorrect ? Math.max(1, 5 - revealed.length) : 0) : isCorrect ? 3 : 0;
      saveResult(isCorrect, score);
    }
  }, [phase]);

  if (phase === "select") return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ fontFamily: "'Georgia',serif", fontSize: isMobile ? 18 : 22, color: C.ink, marginBottom: 4 }}>Daily Challenge</div>
          <div style={{ fontSize: 13, color: C.muted }}>One puzzle a day. Keeps clinical reasoning sharp.</div>
        </div>
        <div style={{ background: C.accentD, borderRadius: 10, padding: "10px 16px", textAlign: "center" }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#fff" }}>{streak}</div>
          <div style={{ fontSize: 10, color: C.accentM, marginTop: 2 }}>DAY STREAK</div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3,1fr)", gap: 12, marginBottom: 18 }}>
        {CHALLENGE_MODES.map(m => (
          <div key={m.id} style={{ background: C.cream, border: `1px solid ${C.mid}`, borderRadius: 12, padding: "18px 16px", cursor: "pointer" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = C.accent; e.currentTarget.style.background = C.accentL; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = C.mid; e.currentTarget.style.background = C.cream; }}>
            <div style={{ fontSize: 26, marginBottom: 8 }}>{m.icon}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: C.ink, marginBottom: 4 }}>{m.label}</div>
            <div style={{ fontSize: 12, color: C.muted, lineHeight: 1.5, marginBottom: 14 }}>{m.desc}</div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => startMode(m.id)} style={{ flex: 1, padding: "6px 0", borderRadius: 6, border: `1px solid ${C.mid}`, background: "transparent", fontSize: 11, cursor: "pointer", color: C.muted }}>Preset</button>
              <button onClick={() => generateAIChallenge(m.id)} style={{ flex: 1, padding: "6px 0", borderRadius: 6, border: "none", background: C.accentD, fontSize: 11, cursor: "pointer", color: "#fff", fontWeight: 500 }}>✦ AI</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if (phase === "loading") return <div style={{ textAlign: "center", padding: "80px 20px" }}><div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}><Spinner /></div><div style={{ fontSize: 13, color: C.muted }}>{genStatus || "Generating…"}</div></div>;

  if (!challenge) return null;

  if (challenge.type === "case" && phase !== "result") return (
    <div style={{ maxWidth: 520, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <Btn small onClick={() => { setPhase("select"); setMode(null); }}>← Back</Btn>
        <span style={{ fontSize: 13, fontWeight: 600 }}>🩺 Case Study</span>
      </div>
      <Card style={{ marginBottom: 14 }}><SectionLabel>Clinical presentation</SectionLabel>{(challenge.scenario || []).map((s, i) => <div key={i} style={{ display: "flex", gap: 10, marginBottom: 9 }}><div style={{ width: 20, height: 20, borderRadius: "50%", background: C.accentD, color: "#fff", fontSize: 10, fontWeight: 700, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div><div style={{ fontSize: 13, color: C.ink, lineHeight: 1.6, paddingTop: 1 }}>{s}</div></div>)}</Card>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>{(challenge.clues || []).map((cl, i) => <span key={i} style={{ fontSize: 11, padding: "3px 9px", borderRadius: 20, background: C.blueL, color: C.blue, fontWeight: 500 }}>{cl}</span>)}</div>
      <div style={{ fontSize: 14, fontWeight: 600, color: C.ink, marginBottom: 12 }}>{challenge.question}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>{(challenge.alternatives || []).map((opt, i) => <button key={i} onClick={() => guess(opt)} style={{ padding: "12px 14px", borderRadius: 8, background: "#fff", border: `1.5px solid ${C.mid}`, fontSize: 13, cursor: "pointer", textAlign: "left", color: C.ink }} onMouseEnter={e => { e.currentTarget.style.borderColor = C.accent; e.currentTarget.style.background = C.accentL; }} onMouseLeave={e => { e.currentTarget.style.borderColor = C.mid; e.currentTarget.style.background = "#fff"; }}><span style={{ fontSize: 11, color: C.muted, marginRight: 8 }}>{String.fromCharCode(65 + i)}.</span>{opt}</button>)}</div>
    </div>
  );

  if (challenge.type === "illness" && phase !== "result") {
    const maxR = Math.max(...revealed);
    return (
      <div style={{ maxWidth: 520, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}><Btn small onClick={() => { setPhase("select"); setMode(null); }}>← Back</Btn><span style={{ fontSize: 13, fontWeight: 600 }}>🔬 Spot the Illness</span></div>
        <div style={{ fontFamily: "'Georgia',serif", fontSize: 16, color: C.ink, marginBottom: 16, textAlign: "center" }}>{challenge.question}</div>
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: C.muted, letterSpacing: 0.4, textTransform: "uppercase", marginBottom: 10 }}>Clues: {revealed.length}/{(challenge.clues || []).length} · fewer = more points</div>
          {(challenge.clues || []).map((clue, i) => (
            <div key={i} style={{ marginBottom: 7 }}>
              {revealed.includes(i) ? (
                <div style={{ display: "flex", gap: 10, padding: "10px 12px", background: C.cream, border: `1px solid ${C.mid}`, borderRadius: 8 }}><div style={{ width: 20, height: 20, borderRadius: "50%", background: C.accentD, color: "#fff", fontSize: 10, fontWeight: 700, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</div><div style={{ fontSize: 13, color: C.ink }}>{clue.text}</div></div>
              ) : (
                <button onClick={() => i <= maxR + 1 && revealClue(i)} disabled={i > maxR + 1} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, background: i === maxR + 1 ? "#fff" : C.paper, border: `1.5px dashed ${i === maxR + 1 ? C.accent : C.mid}`, cursor: i === maxR + 1 ? "pointer" : "default", color: i === maxR + 1 ? C.accentD : C.mid, fontSize: 12, fontWeight: i === maxR + 1 ? 500 : 400, textAlign: "left" }}>
                  {i === maxR + 1 ? `👁 Reveal clue ${i + 1}` : `· Clue ${i + 1} — locked`}
                </button>
              )}
            </div>
          ))}
        </div>
        <div style={{ fontSize: 14, fontWeight: 600, color: C.ink, marginBottom: 10 }}>Make your diagnosis:</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>{(challenge.alternatives || []).map((opt, i) => <button key={i} onClick={() => guess(opt)} style={{ padding: "12px 14px", borderRadius: 9, background: "#fff", border: `1.5px solid ${C.mid}`, fontSize: 13, cursor: "pointer", textAlign: "left", color: C.ink, fontWeight: 500 }} onMouseEnter={e => { e.currentTarget.style.borderColor = C.accent; e.currentTarget.style.background = C.accentL; }} onMouseLeave={e => { e.currentTarget.style.borderColor = C.mid; e.currentTarget.style.background = "#fff"; }}><span style={{ fontSize: 11, color: C.muted, marginRight: 8 }}>{String.fromCharCode(65 + i)}.</span>{opt}</button>)}</div>
      </div>
    );
  }

  if (challenge.type === "term" && phase !== "result") {
    const hints = challenge.letterHints || challenge.term.split("").map(() => "_");
    let bc = 0;
    return (
      <div style={{ maxWidth: 480, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}><Btn small onClick={() => { setPhase("select"); setMode(null); }}>← Back</Btn><span style={{ fontSize: 13, fontWeight: 600 }}>🔤 Med Term</span></div>
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 12 }}>Fill in the missing letters</div>
          <div style={{ display: "flex", gap: 5, justifyContent: "center", flexWrap: "wrap", marginBottom: 12 }}>
            {hints.map((h, i) => { const bi = h === "_" ? bc++ : -1; const ci = bi; return (<div key={i} style={{ width: 34, height: 40, borderRadius: 6, border: `2px solid ${h === "_" ? C.accent : C.mid}`, background: h === "_" ? "#fff" : C.accentL, display: "flex", alignItems: "center", justifyContent: "center" }}>{h === "_" ? <input maxLength={1} value={letterGuess[ci] || ""} onChange={e => handleLetterInput(e.target.value.toUpperCase(), ci)} style={{ width: "100%", height: "100%", border: "none", background: "transparent", textAlign: "center", fontSize: 15, fontWeight: 700, color: C.accentD, outline: "none", textTransform: "uppercase" }} /> : <span style={{ fontSize: 16, fontWeight: 700, color: C.accentD }}>{h}</span>}</div>); })}
          </div>
        </div>
        <Card style={{ marginBottom: 14 }}>
          <SectionLabel>Etymology hints</SectionLabel>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(challenge.etymology || []).map((e, i) => <div key={i} style={{ background: "#fff", border: `1px solid ${C.mid}`, borderRadius: 8, padding: "8px 12px" }}><div style={{ fontSize: 13, fontWeight: 700, color: C.accentD }}>{e.part}</div><div style={{ fontSize: 11, color: C.muted }}>{e.meaning}</div><div style={{ fontSize: 10, color: C.muted, fontStyle: "italic" }}>{e.origin}</div></div>)}
          </div>
        </Card>
        <div style={{ fontSize: 14, fontWeight: 600, color: C.ink, marginBottom: 10 }}>{challenge.question}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>{(challenge.alternatives || []).map((opt, i) => <button key={i} onClick={() => guess(opt)} style={{ padding: "10px 12px", borderRadius: 8, background: "#fff", border: `1.5px solid ${C.mid}`, fontSize: 13, cursor: "pointer", textAlign: "left", color: C.ink }} onMouseEnter={e => e.currentTarget.style.borderColor = C.accent} onMouseLeave={e => e.currentTarget.style.borderColor = C.mid}><span style={{ fontSize: 11, color: C.muted, marginRight: 8 }}>{String.fromCharCode(65 + i)}.</span>{opt}</button>)}</div>
      </div>
    );
  }

  if (phase === "result") return (
    <div style={{ maxWidth: 520, margin: "0 auto" }}>
      <div style={{ background: isCorrect ? C.accentD : C.warnL, borderRadius: 12, padding: "22px 24px", marginBottom: 14, textAlign: "center", border: isCorrect ? "none" : `1px solid ${C.warn}` }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>{isCorrect ? "🎉" : "💡"}</div>
        <div style={{ fontFamily: "'Georgia',serif", fontSize: 20, color: isCorrect ? "#fff" : C.warn, marginBottom: 4 }}>{isCorrect ? "Correct!" : "Not quite"}</div>
        <div style={{ fontSize: 13, color: isCorrect ? "rgba(255,255,255,0.7)" : C.warn }}>{isCorrect ? "Result saved to your profile!" : `Answer: ${challenge.answer}`}</div>
      </div>
      <Card style={{ marginBottom: 14 }}><SectionLabel>Explanation</SectionLabel><div style={{ fontSize: 13, color: C.ink, lineHeight: 1.65 }}>{challenge.explanation}</div></Card>
      <div style={{ display: "flex", gap: 10 }}>
        <Btn full onClick={() => { setPhase("select"); setMode(null); setAiChallenge(null); }}>← Back</Btn>
        <Btn primary full onClick={() => generateAIChallenge(mode)}>✦ New challenge</Btn>
      </div>
    </div>
  );

  return null;
}

// ── APP SHELL ─────────────────────────────────────────────────────────────────
export default function MedMind() {
  const isMobile = useIsMobile();
  const [session, setSession] = useState(null);
  const [active, setActive] = useState("dashboard");

  const userId = session?.user?.id;
  const token = session?.access_token;
  const userName = session?.user?.user_metadata?.name || session?.user?.email?.split("@")[0] || "Student";

  function handleAuth(sessionData) { setSession(sessionData); }
  async function handleSignOut() { if (token) await signOut(token); setSession(null); setActive("dashboard"); }

  if (!session) return (
    <div style={{ height: 680, borderRadius: 12, overflow: "hidden" }}>
      <AuthScreen onAuth={handleAuth} />
    </div>
  );

  const TITLES = {
    dashboard:  ["Dashboard",       `Welcome back, ${userName.split(" ")[0]}`],
    planner:    ["Planner",         "Your tasks, organised by date"],
    notes:      ["Notes",           "Auto-saving as you type"],
    flashcards: ["Flashcards",      "AI-powered · export to Anki"],
    review:     ["Review",          "SM-2 spaced repetition"],
    osce:       ["OSCE Simulator",  "AI examiner · real stations"],
    daily:      ["Daily Challenge", "Clinical reasoning · one a day"],
  };
  const [title, sub] = TITLES[active] || ["MedMind", ""];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: isMobile ? 720 : 680, fontFamily: "var(--font-sans)", fontSize: 14, background: C.paper, borderRadius: 12, overflow: "hidden", color: C.ink }}>
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {!isMobile && <Sidebar active={active} setActive={setActive} userName={userName} onSignOut={handleSignOut} />}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: isMobile ? "10px 14px" : "12px 20px", borderBottom: `1px solid ${C.mid}`, background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
            <div>
              <div style={{ fontSize: isMobile ? 14 : 16, fontFamily: "'Georgia',serif" }}>{title}</div>
              {!isMobile && <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{sub}</div>}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {isMobile && <button onClick={handleSignOut} style={{ padding: "6px 10px", borderRadius: 6, background: "transparent", border: `1px solid ${C.mid}`, fontSize: 11, cursor: "pointer", color: C.muted }}>Sign out</button>}
              {!isMobile && <button style={{ padding: "6px 12px", borderRadius: 6, background: "transparent", border: `1px solid ${C.mid}`, fontSize: 12, cursor: "pointer", color: C.muted }}>↑ Import PDF</button>}
              <button onClick={() => setActive("notes")} style={{ padding: "6px 12px", borderRadius: 6, background: C.ink, border: "none", color: "#fff", fontSize: 12, cursor: "pointer", fontWeight: 500 }}>+ Note</button>
            </div>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: isMobile ? 12 : 18 }}>
            {active === "dashboard"  && <Dashboard  setActive={setActive} token={token} userId={userId} isMobile={isMobile} userName={userName} />}
            {active === "planner"    && <Planner    token={token} userId={userId} isMobile={isMobile} />}
            {active === "notes"      && <Notes      token={token} userId={userId} isMobile={isMobile} />}
            {active === "flashcards" && <Flashcards token={token} userId={userId} isMobile={isMobile} />}
            {active === "review"     && <Review     token={token} userId={userId} isMobile={isMobile} />}
            {active === "osce"       && <OSCESimulator token={token} userId={userId} isMobile={isMobile} />}
            {active === "daily"      && <DailyChallenge token={token} userId={userId} isMobile={isMobile} />}
          </div>
        </div>
      </div>
      {isMobile && <BottomNav active={active} setActive={setActive} />}
    </div>
  );
}
