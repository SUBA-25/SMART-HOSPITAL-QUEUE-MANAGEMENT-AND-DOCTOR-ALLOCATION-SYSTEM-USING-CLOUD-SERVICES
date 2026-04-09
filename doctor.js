S
Copy

// ════════════════════════════════════════════════════════
//  ALL LOGIC EMBEDDED — NO EXTERNAL FILES NEEDED
//  Uses localStorage key "smartqueue_patients"
//  Patient page (script.js) writes to same key
// ════════════════════════════════════════════════════════
 
const STORAGE_KEY = "smartqueue_patients";
 
function db_getAll() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch(e) { return []; }
}
 
function db_updateStatus(id, status) {
  const all = db_getAll();
  const p   = all.find(p => p.id === id);
  if (!p) return;
  p.status = status;
  if (status === "done" || status === "cancelled") {
    p.servedAt = new Date().toISOString();
    p.waitMins = p.registeredAt
      ? Math.max(0, Math.round((Date.now() - new Date(p.registeredAt).getTime()) / 60000))
      : 0;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}
 
const DOCTORS = [
  { id:0, name:"Dr. Ravi",   spec:"General Physician", initials:"RV", status:"available" },
  { id:1, name:"Dr. Meena",  spec:"Cardiologist",      initials:"MN", status:"available" },
  { id:2, name:"Dr. Arjun",  spec:"Dermatologist",     initials:"AJ", status:"available" },
  { id:3, name:"Dr. Kiran",  spec:"Neurologist",       initials:"KR", status:"available" },
  { id:4, name:"Dr. Priya",  spec:"Orthopedic",        initials:"PR", status:"available" },
  { id:5, name:"Dr. Sanjay", spec:"Pediatrician",      initials:"SJ", status:"available" },
  { id:6, name:"Dr. Anjali", spec:"Gynecologist",      initials:"AN", status:"available" },
  { id:7, name:"Dr. Vivek",  spec:"ENT Specialist",    initials:"VK", status:"available" }
];
 
let currentFilter = "all";
let openDoctorId  = null;
 
function updateHeaderStats() {
  const all = db_getAll();
  document.getElementById("gTotal").textContent   = all.length;
  document.getElementById("gWaiting").textContent = all.filter(p => p.status === "waiting").length;
  document.getElementById("gServed").textContent  = all.filter(p => p.status === "done").length;
  document.getElementById("gDoctors").textContent = DOCTORS.filter(d => d.status === "available").length;
}
 
function filterDoctors(filter, el) {
  currentFilter = filter;
  document.querySelectorAll(".filter-tab").forEach(t => t.classList.remove("active"));
  el.classList.add("active");
  renderGrid();
}
 
function renderGrid() {
  const all      = db_getAll();
  const grid     = document.getElementById("doctorsGrid");
  const filtered = DOCTORS.filter(d => {
    const isBusy = all.some(p => p.doctorId === d.id && p.status === "in-progress");
    const eff    = isBusy ? "busy" : d.status;
    if (currentFilter === "all")       return true;
    if (currentFilter === "available") return eff === "available";
    if (currentFilter === "busy")      return eff === "busy";
    if (currentFilter === "break")     return d.status === "offline";
    return true;
  });
  grid.innerHTML = filtered.map(d => buildCard(d, all)).join("");
  updateHeaderStats();
}
 
function buildCard(d, all) {
  const waiting   = all.filter(p => p.doctorId === d.id && p.status === "waiting");
  const current   = all.find(p  => p.doctorId === d.id && p.status === "in-progress");
  const servedCnt = all.filter(p => p.doctorId === d.id && p.status === "done").length;
  const isBusy    = !!current;
  const cs        = d.status === "offline" ? "break" : isBusy ? "busy" : "available";
  const badge     = cs==="available" ? '<span class="doc-status-badge available">Available</span>'
                  : cs==="busy"      ? '<span class="doc-status-badge busy">Busy</span>'
                                     : '<span class="doc-status-badge break">On Break</span>';
  const currBlock = current
    ? `<div class="card-current">
        <div class="curr-label"><span style="width:7px;height:7px;border-radius:50%;background:#22c55e;display:inline-block"></span>&nbsp;Now Consulting</div>
        <div class="curr-patient">
          <div class="curr-avatar">${current.name.slice(0,2).toUpperCase()}</div>
          <div class="curr-info"><div class="curr-name">${current.name}</div><div class="curr-meta">${current.age} yrs · ${current.problem}</div></div>
          <div class="curr-token">${current.token}</div>
        </div></div>`
    : `<div class="card-current"><div class="no-current">No patient currently</div></div>`;
  const miniItems = waiting.slice(0,3).map((p,i) =>
    `<div class="mini-item ${i===0?"next":""}">
      <div class="mini-pos">${i+1}</div>
      <div style="flex:1;min-width:0"><div class="mini-name">${p.name}</div><div class="mini-cond">${p.problem}</div></div>
      <div class="mini-tok">${p.token}</div>
    </div>`).join("");
  const more      = waiting.length > 3 ? `<div class="show-more" onclick="openModal(${d.id})">+${waiting.length-3} more</div>` : "";
  const queue     = waiting.length ? `<div class="mini-queue">${miniItems}</div>${more}` : `<div class="queue-empty">No patients waiting</div>`;
  return `
    <div class="doctor-card" onclick="openModal(${d.id})">
      <div class="card-header">
        <div class="doc-row">
          <div class="doc-avatar">${d.initials}</div>
          <div class="doc-info"><div class="doc-name">${d.name}</div><div class="doc-spec">${d.spec}</div></div>
          ${badge}
        </div>
        <div class="served-bar"><div class="served-text">Patients served today</div><div class="served-num">${servedCnt}</div></div>
      </div>
      ${currBlock}
      <div class="card-waiting">
        <div class="wait-header"><div class="wait-label">Waiting Queue</div><div class="wait-badge ${waiting.length===0?"zero":""}">${waiting.length}</div></div>
        ${queue}
      </div>
      <div class="card-footer">
        <button class="call-btn" onclick="event.stopPropagation();callNext(${d.id})" ${d.status==="offline"?"disabled":""}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          Call Next Patient
        </button>
      </div>
    </div>`;
}
 
function callNext(docId) {
  const all = db_getAll();
  const cur = all.find(p => p.doctorId === docId && p.status === "in-progress");
  if (cur) db_updateStatus(cur.id, "done");
  const next = db_getAll()
    .filter(p => p.doctorId === docId && p.status === "waiting")
    .sort((a,b) => {
      if (a.type==="emergency" && b.type!=="emergency") return -1;
      if (b.type==="emergency" && a.type!=="emergency") return 1;
      return new Date(a.registeredAt) - new Date(b.registeredAt);
    })[0];
  const doc = DOCTORS[docId];
  if (next) { db_updateStatus(next.id,"in-progress"); doc.status="busy"; showToast(`🔔 ${doc.name} — Now calling ${next.name} (${next.token})`); }
  else      { doc.status="available"; showToast(`✅ ${doc.name} — All patients seen!`); }
  renderGrid();
  if (openDoctorId === docId) renderModal(docId);
}
 
function openModal(docId) { openDoctorId=docId; renderModal(docId); document.getElementById("modalBackdrop").classList.add("open"); }
 
function renderModal(docId) {
  const d=DOCTORS[docId], all=db_getAll(), pts=all.filter(p=>p.doctorId===docId);
  const waiting=pts.filter(p=>p.status==="waiting"), cur=pts.find(p=>p.status==="in-progress"), srv=pts.filter(p=>p.status==="done").length;
  document.getElementById("modalAvatar").textContent=d.initials;
  document.getElementById("modalDocName").textContent=d.name;
  document.getElementById("modalDocSpec").textContent=d.spec;
  document.getElementById("modalStats").innerHTML=`
    <div class="m-stat"><div class="m-stat-num">${pts.length}</div><div class="m-stat-label">Total Today</div></div>
    <div class="m-stat"><div class="m-stat-num">${srv}</div><div class="m-stat-label">Served</div></div>
    <div class="m-stat"><div class="m-stat-num">${waiting.length}</div><div class="m-stat-label">Waiting</div></div>
    <div class="m-stat"><div class="m-stat-num">${cur?1:0}</div><div class="m-stat-label">In Progress</div></div>`;
  document.getElementById("modalCurrent").innerHTML=cur
    ? `<div class="m-current-box"><div class="m-curr-name">${cur.name}</div><div class="m-curr-meta">${cur.age} yrs · ${cur.problem}</div><span class="m-curr-tag">${cur.token} · ${cur.type.toUpperCase()}</span></div>`
    : `<div class="m-no-current">No patient in progress</div>`;
  document.getElementById("modalWaitList").innerHTML=waiting.length
    ? waiting.map((p,i)=>`<div class="m-wait-item ${i===0?"next":""}"><div class="m-wait-pos">${i+1}</div><div class="m-wait-info"><div class="m-wait-name">${p.name}</div><div class="m-wait-detail">${p.age} yrs · ${p.problem}</div></div><div class="m-wait-right"><div class="m-tok">${p.token}</div><span class="m-pill waiting">${p.type}</span></div></div>`).join("")
    : `<div style="color:var(--text-muted);font-size:0.82rem;font-style:italic;padding:10px 0">No patients waiting</div>`;
  document.getElementById("modalCallBtn").disabled=waiting.length===0&&!cur;
  document.getElementById("modalTable").innerHTML=pts.length
    ? pts.map(p=>{
        const pc={waiting:"waiting","in-progress":"in-progress",done:"done",cancelled:"done"}[p.status]||"done";
        const lb={waiting:"Waiting","in-progress":"In Progress",done:"Done",cancelled:"Cancelled"}[p.status]||p.status;
        return `<tr><td><div class="pt-name">${p.name}</div><div class="pt-id">${p.age} yrs · ${p.type}</div></td><td>${p.age}</td><td>${p.problem}</td><td style="font-weight:700;color:var(--accent)">${p.token}</td><td><span class="m-pill ${pc}">${lb}</span></td></tr>`;
      }).join("")
    : `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;font-style:italic">No patients yet</td></tr>`;
}
 
function modalCallNext() { if (openDoctorId!==null) callNext(openDoctorId); }
function closeModal(e)   { if (e.target===document.getElementById("modalBackdrop")) closeModalDirect(); }
function closeModalDirect() { document.getElementById("modalBackdrop").classList.remove("open"); openDoctorId=null; }
 
let toastTimer;
function showToast(msg) {
  const t=document.getElementById("toast"); t.textContent=msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove("show"),3000);
}
 
// ── POLLING: checks localStorage every second ─────────────
let lastSnap = "";
setInterval(() => {
  const cur = localStorage.getItem(STORAGE_KEY) || "";
  if (cur !== lastSnap) {
    lastSnap = cur;
    renderGrid();
    if (openDoctorId !== null) renderModal(openDoctorId);
  }
}, 1000);
 
// ── INIT ──────────────────────────────────────────────────
renderGrid();
lastSnap = localStorage.getItem(STORAGE_KEY) || "";