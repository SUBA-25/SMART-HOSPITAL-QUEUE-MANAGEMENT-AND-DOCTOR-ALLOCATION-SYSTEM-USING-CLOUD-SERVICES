
Copy

// ============================================================
//  shared.js  —  single source of truth for both pages
//  Uses localStorage + BroadcastChannel for live sync
// ============================================================
 
const STORAGE_KEY = "smartqueue_patients";
const CH = new BroadcastChannel("smartqueue");
 
// ── READ ──────────────────────────────────────────────────
function db_getAll() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch { return []; }
}
 
// ── WRITE (single patient) ────────────────────────────────
function db_save(patient) {
  const all = db_getAll();
  const idx = all.findIndex(p => p.id === patient.id);
  if (idx >= 0) all[idx] = patient;
  else all.push(patient);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  CH.postMessage({ type: "PATIENT_ADDED", patient });
}
 
// ── UPDATE STATUS ─────────────────────────────────────────
function db_updateStatus(id, status) {
  const all = db_getAll();
  const p = all.find(p => p.id === id);
  if (!p) return;
  p.status = status;
  if (status === "done" || status === "cancelled") {
    p.servedAt = new Date().toISOString();
    p.waitMins = p.registeredAt
      ? Math.max(0, Math.round((Date.now() - new Date(p.registeredAt).getTime()) / 60000))
      : 0;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  CH.postMessage({ type: "STATUS_UPDATED", id, status });
}
 
// ── CLEAR ALL (dev helper) ────────────────────────────────
function db_clear() {
  localStorage.removeItem(STORAGE_KEY);
  CH.postMessage({ type: "CLEARED" });
}
 