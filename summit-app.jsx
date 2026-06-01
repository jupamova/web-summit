import { useState, useEffect, useCallback, useRef } from "react";

const CATEGORIES = [
  { id: "automation", label: "Automatización", icon: "⚡", color: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE" },
  { id: "tasks", label: "Gestión de tareas", icon: "📋", color: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
  { id: "collab", label: "Colaboración", icon: "🤝", color: "#D97706", bg: "#FFFBEB", border: "#FDE68A" },
  { id: "data", label: "Análisis y datos", icon: "📊", color: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE" },
];

const ADMIN_CODE = "summit2025";

const SAMPLE_PROJECTS = [
  { id: "p1", name: "Pipeline de onboarding automático con IA", author: "María F.", org: "TechCorp", category: "automation", saving: 52000, description: "Redujo 3 semanas de onboarding a 2 días usando LLMs para generar documentación personalizada.", votes: [], timestamp: Date.now() - 3600000 },
  { id: "p2", name: "Sistema predictivo de priorización de tickets", author: "Carlos R.", org: "DevOps Co.", category: "tasks", saving: 28000, description: "ML para asignar tickets automáticamente al equipo correcto con 94% de precisión.", votes: [], timestamp: Date.now() - 3000000 },
  { id: "p3", name: "Dashboard unificado de KPIs en tiempo real", author: "Ana T.", org: "Analytics Inc.", category: "data", saving: 18500, description: "Consolidó 12 reportes manuales semanales en un solo tablero actualizado cada 5 minutos.", votes: [], timestamp: Date.now() - 2400000 },
  { id: "p4", name: "Contratos inteligentes con firma digital", author: "Luis H.", org: "LegalTech", category: "automation", saving: 41000, description: "De 5 días a 4 horas por contrato con validación automática de cláusulas.", votes: [], timestamp: Date.now() - 1800000 },
];

const SAMPLE_COMMENTS = [
  { id: "c1", user: "Ricardo M.", text: "El proyecto de onboarding es exactamente lo que necesitamos. ¿Qué LLM usaron?", timestamp: Date.now() - 1200000 },
  { id: "c2", user: "Patricia V.", text: "Los ahorros del sistema de contratos son impresionantes. Queremos implementar algo similar.", timestamp: Date.now() - 900000 },
  { id: "c3", user: "Jorge C.", text: "¿Alguien del equipo de tickets puede compartir más detalles técnicos?", timestamp: Date.now() - 600000 },
];

function timeAgo(ts) {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return "ahora";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

function formatMoney(n) {
  return new Intl.NumberFormat("es-CR", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
}

export default function SummitApp() {
  const [tab, setTab] = useState("submit");
  const [projects, setProjects] = useState([]);
  const [comments, setComments] = useState([]);
  const [votingOpen, setVotingOpen] = useState(true);
  const [submissionsOpen, setSubmissionsOpen] = useState(true);
  const [userId] = useState(() => "user_" + Math.random().toString(36).slice(2, 9));
  const [myVotes, setMyVotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [adminInput, setAdminInput] = useState("");
  const [toast, setToast] = useState(null);
  const chatRef = useRef(null);

  const [form, setForm] = useState({ name: "", org: "", projectName: "", category: "automation", saving: "", description: "" });
  const [chatMsg, setChatMsg] = useState("");

  const showToast = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = useCallback(async () => {
    try {
      const [pRes, cRes, vRes, stRes] = await Promise.all([
        window.storage.get("summit_projects").catch(() => null),
        window.storage.get("summit_comments").catch(() => null),
        window.storage.get(`summit_votes_${userId}`).catch(() => null),
        window.storage.get("summit_status").catch(() => null),
      ]);
      setProjects(pRes ? JSON.parse(pRes.value) : SAMPLE_PROJECTS);
      setComments(cRes ? JSON.parse(cRes.value) : SAMPLE_COMMENTS);
      setMyVotes(vRes ? JSON.parse(vRes.value) : []);
      if (stRes) {
        const st = JSON.parse(stRes.value);
        setVotingOpen(st.votingOpen ?? true);
        setSubmissionsOpen(st.submissionsOpen ?? true);
      }
    } catch {
      setProjects(SAMPLE_PROJECTS);
      setComments(SAMPLE_COMMENTS);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    const interval = setInterval(loadData, 8000);
    return () => clearInterval(interval);
  }, [loadData]);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [comments, tab]);

  const saveProjects = async (updated) => {
    setProjects(updated);
    await window.storage.set("summit_projects", JSON.stringify(updated)).catch(() => {});
  };

  const saveComments = async (updated) => {
    setComments(updated);
    await window.storage.set("summit_comments", JSON.stringify(updated)).catch(() => {});
  };

  const handleSubmit = async () => {
    if (!form.name || !form.projectName || !form.saving || !form.description) {
      showToast("Completa todos los campos", "err");
      return;
    }
    if (!submissionsOpen) { showToast("El envío de proyectos está cerrado", "err"); return; }
    setSubmitting(true);
    const newP = {
      id: "p" + Date.now(),
      name: form.projectName,
      author: form.name,
      org: form.org,
      category: form.category,
      saving: parseFloat(form.saving.replace(/[^0-9.]/g, "")) || 0,
      description: form.description,
      votes: [],
      timestamp: Date.now(),
    };
    await saveProjects([...projects, newP]);
    setForm({ name: "", org: "", projectName: "", category: "automation", saving: "", description: "" });
    setSubmitting(false);
    showToast("¡Proyecto enviado!");
    setTab("vote");
  };

  const handleVote = async (projectId) => {
    if (!votingOpen) { showToast("La votación está cerrada", "err"); return; }
    if (myVotes.includes(projectId)) {
      showToast("Ya votaste por este proyecto", "err");
      return;
    }
    if (myVotes.length >= 3) {
      showToast("Máximo 3 votos por persona", "err");
      return;
    }
    const updated = projects.map(p => p.id === projectId ? { ...p, votes: [...p.votes, userId] } : p);
    const newMyVotes = [...myVotes, projectId];
    setMyVotes(newMyVotes);
    await saveProjects(updated);
    await window.storage.set(`summit_votes_${userId}`, JSON.stringify(newMyVotes)).catch(() => {});
    showToast("¡Voto registrado!");
  };

  const handleComment = async () => {
    if (!chatMsg.trim()) return;
    const newC = { id: "c" + Date.now(), user: form.name || "Participante", text: chatMsg.trim(), timestamp: Date.now() };
    await saveComments([...comments, newC]);
    setChatMsg("");
  };

  const toggleVoting = async () => {
    const next = !votingOpen;
    setVotingOpen(next);
    await window.storage.set("summit_status", JSON.stringify({ votingOpen: next, submissionsOpen })).catch(() => {});
    showToast(next ? "Votación abierta" : "Votación cerrada");
  };

  const toggleSubmissions = async () => {
    const next = !submissionsOpen;
    setSubmissionsOpen(next);
    await window.storage.set("summit_status", JSON.stringify({ votingOpen, submissionsOpen: next })).catch(() => {});
    showToast(next ? "Envíos abiertos" : "Envíos cerrados");
  };

  const clearAll = async () => {
    await Promise.all([
      window.storage.set("summit_projects", JSON.stringify([])).catch(() => {}),
      window.storage.set("summit_comments", JSON.stringify([])).catch(() => {}),
    ]);
    setProjects([]);
    setComments([]);
    showToast("Datos borrados");
  };

  const sorted = [...projects].sort((a, b) => b.votes.length - a.votes.length);
  const totalVotes = projects.reduce((s, p) => s + p.votes.length, 0);
  const totalSavings = projects.reduce((s, p) => s + p.saving, 0);
  const maxVotes = sorted[0]?.votes.length || 1;

  const catMap = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300, flexDirection: "column", gap: 16 }}>
      <div style={{ width: 36, height: 36, borderRadius: "50%", border: "2px solid #e5e7eb", borderTopColor: "#111", animation: "spin 0.7s linear infinite" }} />
      <p style={{ fontSize: 14, color: "#6b7280", fontFamily: "'DM Sans', sans-serif" }}>Cargando summit...</p>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  const fonts = `@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=DM+Mono:wght@500&display=swap');`;

  const css = `
    ${fonts}
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .summit-app { font-family: 'DM Sans', sans-serif; max-width: 700px; margin: 0 auto; padding: 0 0 2rem; }
    .header { background: #0a0a0a; color: #fff; padding: 1.5rem 1.5rem 0; }
    .header-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem; }
    .summit-title { font-size: 20px; font-weight: 600; letter-spacing: -0.02em; }
    .summit-sub { font-size: 12px; color: #9ca3af; margin-top: 3px; font-family: 'DM Mono', monospace; }
    .live-badge { display: flex; align-items: center; gap: 6px; background: #1a1a1a; border: 1px solid #2a2a2a; border-radius: 99px; padding: 4px 10px; font-size: 11px; color: #9ca3af; font-family: 'DM Mono', monospace; }
    .live-dot { width: 6px; height: 6px; border-radius: 50%; background: #22c55e; animation: livepulse 2s infinite; flex-shrink: 0; }
    @keyframes livepulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(0.8)} }
    .stats-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: #1a1a1a; border-top: 1px solid #1a1a1a; }
    .stat { background: #0a0a0a; padding: 10px 14px; }
    .stat-val { font-size: 18px; font-weight: 600; color: #fff; font-family: 'DM Mono', monospace; }
    .stat-lbl { font-size: 10px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 2px; }
    .nav { display: flex; background: #fff; border-bottom: 1px solid #f0f0f0; overflow-x: auto; }
    .nav-btn { padding: 12px 16px; font-size: 13px; font-weight: 500; color: #6b7280; background: transparent; border: none; cursor: pointer; white-space: nowrap; border-bottom: 2px solid transparent; font-family: 'DM Sans', sans-serif; transition: color 0.15s; }
    .nav-btn.active { color: #111; border-bottom-color: #111; }
    .nav-btn:hover { color: #111; }
    .screen { padding: 1.25rem 1.5rem; }
    .field { margin-bottom: 14px; }
    .field label { display: block; font-size: 12px; font-weight: 500; color: #374151; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.04em; }
    .field input, .field textarea, .field select { width: 100%; padding: 9px 12px; border: 1px solid #e5e7eb; border-radius: 8px; font-size: 14px; font-family: 'DM Sans', sans-serif; background: #fff; color: #111; transition: border-color 0.15s; outline: none; }
    .field input:focus, .field textarea:focus, .field select:focus { border-color: #111; }
    .field textarea { resize: vertical; min-height: 80px; line-height: 1.5; }
    .cat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .cat-opt { padding: 10px 12px; border: 1.5px solid #e5e7eb; border-radius: 10px; cursor: pointer; transition: all 0.15s; display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 500; color: #374151; background: #fff; }
    .cat-opt.sel { border-color: #111; background: #fafafa; color: #111; }
    .submit-btn { width: 100%; padding: 12px; background: #111; color: #fff; border: none; border-radius: 10px; font-size: 14px; font-weight: 600; font-family: 'DM Sans', sans-serif; cursor: pointer; transition: background 0.15s; margin-top: 4px; }
    .submit-btn:hover { background: #333; }
    .submit-btn:disabled { background: #d1d5db; cursor: not-allowed; }
    .project-card { border: 1px solid #f0f0f0; border-radius: 12px; padding: 14px 16px; margin-bottom: 10px; background: #fff; transition: border-color 0.15s; }
    .project-card:hover { border-color: #d1d5db; }
    .project-card.winner { border-color: #fbbf24; background: #fffbeb; }
    .pcard-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .pcard-meta { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin-bottom: 6px; }
    .cat-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 500; padding: 3px 8px; border-radius: 99px; }
    .saving-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 99px; background: #f0fdf4; color: #15803d; }
    .pcard-title { font-size: 14px; font-weight: 600; color: #111; margin-bottom: 3px; line-height: 1.4; }
    .pcard-author { font-size: 12px; color: #9ca3af; }
    .pcard-desc { font-size: 13px; color: #6b7280; margin-top: 8px; line-height: 1.5; }
    .vote-btn { border: 1.5px solid #e5e7eb; background: #fff; border-radius: 99px; padding: 6px 14px; font-size: 13px; font-weight: 500; font-family: 'DM Sans', sans-serif; cursor: pointer; color: #374151; display: flex; align-items: center; gap: 6px; transition: all 0.15s; flex-shrink: 0; }
    .vote-btn:hover { border-color: #111; }
    .vote-btn.voted { background: #111; color: #fff; border-color: #111; }
    .vote-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .rank-bar-bg { height: 4px; background: #f3f4f6; border-radius: 2px; margin-top: 10px; }
    .rank-bar { height: 4px; border-radius: 2px; background: #111; transition: width 0.6s; }
    .section-title { font-size: 11px; font-weight: 600; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 12px; }
    .chat-area { background: #fafafa; border: 1px solid #f0f0f0; border-radius: 12px; padding: 12px; margin-bottom: 10px; height: 260px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
    .chat-msg { display: flex; flex-direction: column; gap: 3px; }
    .chat-msg-meta { font-size: 11px; color: #9ca3af; }
    .chat-bubble { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 8px 12px; font-size: 13px; color: #374151; line-height: 1.5; display: inline-block; max-width: 90%; }
    .chat-row { display: flex; gap: 8px; }
    .admin-card { background: #fafafa; border: 1px solid #f0f0f0; border-radius: 12px; padding: 14px 16px; margin-bottom: 10px; }
    .admin-btn { padding: 9px 16px; border: 1.5px solid #e5e7eb; background: #fff; border-radius: 8px; font-size: 13px; font-weight: 500; font-family: 'DM Sans', sans-serif; cursor: pointer; color: #374151; transition: all 0.15s; }
    .admin-btn:hover { border-color: #111; color: #111; }
    .admin-btn.danger { border-color: #fca5a5; color: #dc2626; }
    .admin-btn.danger:hover { background: #fef2f2; }
    .admin-btn.active-green { background: #f0fdf4; border-color: #86efac; color: #15803d; }
    .admin-btn.active-amber { background: #fffbeb; border-color: #fcd34d; color: #92400e; }
    .toast { position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); background: #111; color: #fff; padding: 10px 20px; border-radius: 99px; font-size: 13px; font-weight: 500; font-family: 'DM Sans', sans-serif; z-index: 999; animation: fadeup 0.2s; }
    .toast.err { background: #dc2626; }
    @keyframes fadeup { from{opacity:0;transform:translateX(-50%) translateY(10px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
    .votes-left { display: flex; gap: 4px; align-items: center; margin-bottom: 12px; }
    .vote-pip { width: 10px; height: 10px; border-radius: 50%; background: #111; }
    .vote-pip.used { background: #e5e7eb; }
    .winner-crown { font-size: 14px; margin-right: 4px; }
    .cat-filter { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
    .cf-btn { padding: 5px 12px; border: 1px solid #e5e7eb; border-radius: 99px; font-size: 12px; font-weight: 500; cursor: pointer; background: #fff; color: #6b7280; font-family: 'DM Sans', sans-serif; transition: all 0.15s; }
    .cf-btn.active { background: #111; border-color: #111; color: #fff; }
    .no-projects { text-align: center; padding: 3rem 1rem; color: #9ca3af; font-size: 14px; }
  `;

  const [filter, setFilter] = useState("all");
  const filtered = sorted.filter(p => filter === "all" || p.category === filter);

  return (
    <div className="summit-app">
      <style>{css}</style>

      {toast && <div className={`toast${toast.type === "err" ? " err" : ""}`}>{toast.msg}</div>}

      <div className="header">
        <div className="header-top">
          <div>
            <div className="summit-title">Productivity Summit</div>
            <div className="summit-sub">VOTACIÓN EN VIVO · {new Date().toLocaleDateString("es-CR", { day: "numeric", month: "long", year: "numeric" })}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end" }}>
            <div className="live-badge"><div className="live-dot" />{projects.length} proyectos</div>
            {!submissionsOpen && <div className="live-badge" style={{ color: "#f87171" }}>Envíos cerrados</div>}
            {!votingOpen && <div className="live-badge" style={{ color: "#f87171" }}>Votación cerrada</div>}
          </div>
        </div>
        <div className="stats-row">
          <div className="stat">
            <div className="stat-val">{projects.length}</div>
            <div className="stat-lbl">Proyectos</div>
          </div>
          <div className="stat">
            <div className="stat-val">{totalVotes}</div>
            <div className="stat-lbl">Votos totales</div>
          </div>
          <div className="stat">
            <div className="stat-val">${Math.round(totalSavings / 1000)}K</div>
            <div className="stat-lbl">Ahorros totales</div>
          </div>
        </div>
      </div>

      <div className="nav">
        {[
          { id: "submit", label: "Enviar proyecto" },
          { id: "vote", label: `Votar (${myVotes.length}/3)` },
          { id: "live", label: "⚡ En vivo" },
          { id: "admin", label: "Admin" },
        ].map(t => (
          <button key={t.id} className={`nav-btn${tab === t.id ? " active" : ""}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* SUBMIT */}
      {tab === "submit" && (
        <div className="screen">
          <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 16, lineHeight: 1.6 }}>
            Comparte el proyecto de productividad más impactante que has implementado. Será visible para toda la audiencia.
          </p>
          <div className="field">
            <label>Tu nombre</label>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Nombre completo" />
          </div>
          <div className="field">
            <label>Organización</label>
            <input value={form.org} onChange={e => setForm({ ...form, org: e.target.value })} placeholder="Empresa o equipo" />
          </div>
          <div className="field">
            <label>Nombre del proyecto</label>
            <input value={form.projectName} onChange={e => setForm({ ...form, projectName: e.target.value })} placeholder="Una oración que describa el proyecto" />
          </div>
          <div className="field">
            <label>Categoría</label>
            <div className="cat-grid">
              {CATEGORIES.map(c => (
                <button
                  key={c.id}
                  className={`cat-opt${form.category === c.id ? " sel" : ""}`}
                  onClick={() => setForm({ ...form, category: c.id })}
                  style={form.category === c.id ? { borderColor: c.color, background: c.bg, color: c.color } : {}}
                >
                  <span>{c.icon}</span> {c.label}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label>Ahorro estimado (USD/año)</label>
            <input value={form.saving} onChange={e => setForm({ ...form, saving: e.target.value })} placeholder="ej. 45000" type="number" min="0" />
          </div>
          <div className="field">
            <label>Descripción</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="¿Qué problema resolvió? ¿Cómo lo implementaron? ¿Qué resultados obtuvieron?" rows={4} />
          </div>
          <button className="submit-btn" onClick={handleSubmit} disabled={submitting || !submissionsOpen}>
            {submitting ? "Enviando..." : submissionsOpen ? "Enviar proyecto →" : "Envíos cerrados"}
          </button>
        </div>
      )}

      {/* VOTE */}
      {tab === "vote" && (
        <div className="screen">
          <div className="votes-left">
            {[0, 1, 2].map(i => <div key={i} className={`vote-pip${i < myVotes.length ? " used" : ""}`} />)}
            <span style={{ fontSize: 12, color: "#9ca3af", marginLeft: 8 }}>{3 - myVotes.length} votos restantes</span>
          </div>
          <div className="cat-filter">
            <button className={`cf-btn${filter === "all" ? " active" : ""}`} onClick={() => setFilter("all")}>Todos ({projects.length})</button>
            {CATEGORIES.map(c => {
              const count = projects.filter(p => p.category === c.id).length;
              if (!count) return null;
              return <button key={c.id} className={`cf-btn${filter === c.id ? " active" : ""}`} onClick={() => setFilter(c.id)}>{c.icon} {c.label} ({count})</button>;
            })}
          </div>
          {filtered.length === 0 && <div className="no-projects">No hay proyectos aún. ¡Sé el primero en enviar uno.</div>}
          {filtered.map((p, i) => {
            const cat = catMap[p.category];
            const isVoted = myVotes.includes(p.id);
            const isWinner = i === 0 && p.votes.length > 0;
            return (
              <div key={p.id} className={`project-card${isWinner ? " winner" : ""}`}>
                <div className="pcard-top">
                  <div style={{ flex: 1 }}>
                    <div className="pcard-meta">
                      {isWinner && <span className="winner-crown">👑</span>}
                      <span className="cat-badge" style={{ background: cat.bg, color: cat.color }}>{cat.icon} {cat.label}</span>
                      {p.saving > 0 && <span className="saving-badge">💰 {formatMoney(p.saving)}/año</span>}
                    </div>
                    <div className="pcard-title">{p.name}</div>
                    <div className="pcard-author">{p.author}{p.org ? ` · ${p.org}` : ""} · {timeAgo(p.timestamp)}</div>
                    {p.description && <div className="pcard-desc">{p.description}</div>}
                  </div>
                  <button
                    className={`vote-btn${isVoted ? " voted" : ""}`}
                    onClick={() => handleVote(p.id)}
                    disabled={isVoted || (!votingOpen)}
                    title={!votingOpen ? "Votación cerrada" : isVoted ? "Ya votaste" : myVotes.length >= 3 ? "Sin votos" : ""}
                  >
                    {isVoted ? "✓" : "↑"} {p.votes.length}
                  </button>
                </div>
                <div className="rank-bar-bg">
                  <div className="rank-bar" style={{ width: `${Math.round(p.votes.length / maxVotes * 100)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LIVE */}
      {tab === "live" && (
        <div className="screen">
          <div className="section-title">Ranking en vivo</div>
          {sorted.slice(0, 5).map((p, i) => {
            const cat = catMap[p.category];
            const pct = Math.round(p.votes.length / maxVotes * 100);
            return (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                <div style={{ width: 22, height: 22, borderRadius: "50%", background: i === 0 ? "#111" : "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 600, color: i === 0 ? "#fff" : "#9ca3af", flexShrink: 0 }}>{i + 1}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, alignItems: "center" }}>
                    <span style={{ fontSize: 13, fontWeight: 500, color: "#111" }}>{p.name}</span>
                    <span style={{ fontSize: 12, color: "#9ca3af", fontFamily: "'DM Mono', monospace" }}>{p.votes.length}v</span>
                  </div>
                  <div className="rank-bar-bg">
                    <div className="rank-bar" style={{ width: `${pct}%`, background: cat.color }} />
                  </div>
                </div>
              </div>
            );
          })}

          <div style={{ height: 1, background: "#f0f0f0", margin: "1.2rem 0" }} />
          <div className="section-title">Discusión en vivo</div>
          <div className="chat-area" ref={chatRef}>
            {comments.length === 0 && <div style={{ color: "#9ca3af", fontSize: 13, textAlign: "center", marginTop: 80 }}>Sé el primero en comentar</div>}
            {comments.map(c => (
              <div key={c.id} className="chat-msg">
                <div className="chat-msg-meta">{c.user} · {timeAgo(c.timestamp)}</div>
                <div className="chat-bubble">{c.text}</div>
              </div>
            ))}
          </div>
          <div className="chat-row">
            <input
              value={chatMsg}
              onChange={e => setChatMsg(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleComment()}
              placeholder={form.name ? `Comentar como ${form.name}...` : "Comentar (ve a 'Enviar proyecto' para poner tu nombre)"}
              style={{ flex: 1, padding: "9px 12px", border: "1px solid #e5e7eb", borderRadius: 10, fontSize: 13, fontFamily: "'DM Sans', sans-serif", outline: "none" }}
            />
            <button className="submit-btn" style={{ width: "auto", padding: "9px 18px", margin: 0 }} onClick={handleComment}>↑</button>
          </div>
        </div>
      )}

      {/* ADMIN */}
      {tab === "admin" && (
        <div className="screen">
          {!adminMode ? (
            <div>
              <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 14 }}>Ingresa el código de administrador para acceder al panel.</p>
              <div className="chat-row" style={{ gap: 8 }}>
                <input
                  type="password"
                  value={adminInput}
                  onChange={e => setAdminInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && (adminInput === ADMIN_CODE ? setAdminMode(true) : showToast("Código incorrecto", "err"))}
                  placeholder="Código admin"
                  style={{ flex: 1, padding: "9px 12px", border: "1px solid #e5e7eb", borderRadius: 10, fontSize: 13, fontFamily: "'DM Sans', sans-serif", outline: "none" }}
                />
                <button className="submit-btn" style={{ width: "auto", padding: "9px 18px", margin: 0 }}
                  onClick={() => adminInput === ADMIN_CODE ? setAdminMode(true) : showToast("Código incorrecto", "err")}>
                  Entrar
                </button>
              </div>
              <p style={{ fontSize: 12, color: "#d1d5db", marginTop: 10 }}>Código demo: summit2025</p>
            </div>
          ) : (
            <div>
              <div className="admin-card">
                <div className="section-title" style={{ marginBottom: 10 }}>Control del summit</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <button className={`admin-btn ${submissionsOpen ? "active-green" : "active-amber"}`} onClick={toggleSubmissions}>
                    {submissionsOpen ? "✓ Envíos abiertos" : "✗ Envíos cerrados"}
                  </button>
                  <button className={`admin-btn ${votingOpen ? "active-green" : "active-amber"}`} onClick={toggleVoting}>
                    {votingOpen ? "✓ Votación abierta" : "✗ Votación cerrada"}
                  </button>
                </div>
              </div>

              <div className="admin-card">
                <div className="section-title" style={{ marginBottom: 10 }}>Resumen por categoría</div>
                {CATEGORIES.map(c => {
                  const ps = projects.filter(p => p.category === c.id);
                  const vs = ps.reduce((s, p) => s + p.votes.length, 0);
                  const savings = ps.reduce((s, p) => s + p.saving, 0);
                  return (
                    <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid #f0f0f0", fontSize: 13 }}>
                      <span style={{ color: c.color, fontWeight: 500 }}>{c.icon} {c.label}</span>
                      <span style={{ color: "#6b7280" }}>{ps.length} proyectos · {vs} votos · {formatMoney(savings)}</span>
                    </div>
                  );
                })}
              </div>

              <div className="admin-card">
                <div className="section-title" style={{ marginBottom: 10 }}>Proyectos registrados ({projects.length})</div>
                {sorted.map((p, i) => (
                  <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid #f0f0f0", fontSize: 13 }}>
                    <span style={{ color: "#374151" }}>{i + 1}. {p.name}</span>
                    <span style={{ color: "#9ca3af", fontFamily: "'DM Mono', monospace" }}>{p.votes.length}v · {formatMoney(p.saving)}</span>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <button className="admin-btn" onClick={() => setAdminMode(false)} style={{ flex: 1 }}>Cerrar sesión</button>
                <button className="admin-btn danger" onClick={clearAll} style={{ flex: 1 }}>Borrar todos los datos</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
