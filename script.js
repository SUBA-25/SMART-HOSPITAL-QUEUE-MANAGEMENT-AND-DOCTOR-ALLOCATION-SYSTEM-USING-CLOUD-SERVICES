// ── SHARED DATA LAYER (localStorage) ─────────────────────
const STORAGE_KEY = "smartqueue_patients";

function db_getAll() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}
function db_save(patient) {
  const all = db_getAll();
  const idx = all.findIndex(p => p.id === patient.id);
  if (idx >= 0) all[idx] = patient; else all.push(patient);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}
function db_updateStatus(id, status) {
  const all = db_getAll(), p = all.find(p => p.id === id);
  if (!p) return;
  p.status = status;
  if (status === "done" || status === "cancelled") {
    p.servedAt = new Date().toISOString();
    p.waitMins = p.registeredAt ? Math.max(0, Math.round((Date.now() - new Date(p.registeredAt).getTime()) / 60000)) : 0;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

// ── DOCTORS (id added so doctor page can match) ───────────
const doctors = [
  { id: 0, name: "Dr. Ravi",   spec: "General Physician", initials: "RV", served: 0, status: "available", current: null },
  { id: 1, name: "Dr. Meena",  spec: "Cardiologist",      initials: "MN", served: 0, status: "available", current: null },
  { id: 2, name: "Dr. Arjun",  spec: "Dermatologist",     initials: "AJ", served: 0, status: "available", current: null },
  { id: 3, name: "Dr. Kiran",  spec: "Neurologist",       initials: "KR", served: 0, status: "available", current: null },
  { id: 4, name: "Dr. Priya",  spec: "Orthopedic",        initials: "PR", served: 0, status: "available", current: null },
  { id: 5, name: "Dr. Sanjay", spec: "Pediatrician",      initials: "SJ", served: 0, status: "available", current: null },
  { id: 6, name: "Dr. Anjali", spec: "Gynecologist",      initials: "AN", served: 0, status: "available", current: null },
  { id: 7, name: "Dr. Vivek",  spec: "ENT Specialist",    initials: "VK", served: 0, status: "available", current: null }
];

let tokenCounter = parseInt(localStorage.getItem("smartqueue_tokenctr") || "1");

function getDoctor(problem) {
  const p = problem.toLowerCase();
  const map = {
    "Cardiologist":   ["heart"],
    "Dermatologist":  ["skin"],
    "Neurologist":    ["brain", "head"],
    "Orthopedic":     ["bone", "fracture"],
    "Pediatrician":   ["child", "baby"],
    "ENT Specialist": ["ear", "nose"]
  };
  for (const [spec, keywords] of Object.entries(map)) {
    if (keywords.some(k => p.includes(k))) {
      const doc = doctors.find(d => d.spec === spec && d.status !== "offline");
      if (doc) return doc;
    }
  }
  return doctors.find(d => d.status !== "offline") || doctors[0];
}

function getWaitTime(index) { return index * 5; }

function addPatient() {
  const name    = document.getElementById("name").value.trim();
  const age     = document.getElementById("age").value.trim();
  const problem = document.getElementById("problem").value.trim();
  const type    = document.getElementById("type").value;

  if (!name || !age || !problem) { alert("Please fill in all fields."); return; }

  const docObj = getDoctor(problem);
  const tok    = "T" + String(tokenCounter).padStart(2, "0");

  const patient = {
    id:           tok + "_" + Date.now(),
    token:        tok,
    tokenNum:     tokenCounter,
    name, age, problem,
    doctorId:     docObj.id,          // ← KEY: doctor page uses this
    doctor:       docObj.name,
    spec:         docObj.spec,
    type,
    status:       "waiting",
    registeredAt: new Date().toISOString(),
    servedAt:     null,
    waitMins:     0
  };

  tokenCounter++;
  localStorage.setItem("smartqueue_tokenctr", tokenCounter);
  db_save(patient);

  const res = document.getElementById("tokenResult");
  res.innerHTML = `Token <b>${tok}</b> generated<br>${patient.doctor} · ${patient.spec}<br>Type: ${type.toUpperCase()}`;
  res.classList.add("show");

  document.getElementById("name").value    = "";
  document.getElementById("age").value     = "";
  document.getElementById("problem").value = "";

  renderQueue(); updateStats(); renderDoctors();
}

function callNext() {
  const all       = db_getAll();
  const emergency = all.filter(p => p.type === "emergency" && p.status === "waiting");
  const normal    = all.filter(p => p.type === "normal"    && p.status === "waiting");
  const patient   = emergency.length ? emergency[0] : normal[0];

  if (!patient) { alert("Queue is empty."); return; }

  const prev = all.find(p => p.status === "in-progress");
  if (prev) db_updateStatus(prev.id, "done");

  db_updateStatus(patient.id, "in-progress");

  document.getElementById("servingBox").innerHTML = `
    <div class="serving-row"><span class="serving-key">Token</span><span class="serving-val" style="font-family:var(--mono);color:var(--accent)">${patient.token}</span></div>
    <div class="serving-row"><span class="serving-key">Name</span><span class="serving-val">${patient.name}</span></div>
    <div class="serving-row"><span class="serving-key">Age</span><span class="serving-val">${patient.age}</span></div>
    <div class="serving-row"><span class="serving-key">Problem</span><span class="serving-val">${patient.problem}</span></div>
    <div class="serving-row"><span class="serving-key">Doctor</span><span class="serving-val">${patient.doctor}</span></div>
    <div class="serving-row"><span class="serving-key">Specialization</span><span class="serving-val">${patient.spec}</span></div>
    <div class="serving-row"><span class="serving-key">Status</span><span class="serving-val" style="color:var(--green)">● Serving</span></div>
  `;

  renderQueue(); updateStats(); renderDoctors(); renderHistory();
}

function cancelToken(tokenId) {
  const all = db_getAll();
  const p   = all.find(x => x.token === tokenId);
  if (p) db_updateStatus(p.id, "cancelled");
  renderQueue(); updateStats(); renderHistory();
}

function searchPatient() {
  const val = document.getElementById("searchToken").value.trim();
  const all = db_getAll();
  const p   = all.find(x => x.token === val || x.tokenNum === parseInt(val));
  if (p) {
    const lbl = { waiting: "Waiting", "in-progress": "In Progress", done: "Served", cancelled: "Cancelled" }[p.status] || p.status;
    alert(`Token ${p.token}\nName: ${p.name}\nAge: ${p.age}\nProblem: ${p.problem}\nDoctor: ${p.doctor} (${p.spec})\nType: ${p.type.toUpperCase()}\nStatus: ${lbl}`);
  } else {
    alert("Patient not found.");
  }
}

function renderQueue() {
  const tbody = document.getElementById("queueTable");
  const empty = document.getElementById("queueEmpty");
  const all   = db_getAll();
  const full  = all.filter(p => p.status === "waiting" || p.status === "in-progress");
  full.sort((a, b) => {
    if (a.type === "emergency" && b.type !== "emergency") return -1;
    if (b.type === "emergency" && a.type !== "emergency") return  1;
    return new Date(a.registeredAt) - new Date(b.registeredAt);
  });

  document.getElementById("queueCount").textContent = `${full.length} patient${full.length !== 1 ? "s" : ""}`;

  if (!full.length) { tbody.innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";

  tbody.innerHTML = full.map((p, i) => `
    <tr>
      <td style="font-family:var(--mono);color:var(--accent)">${p.token}</td>
      <td style="font-weight:500">${p.name}</td>
      <td style="color:var(--muted)">${p.age}</td>
      <td>${p.problem}</td>
      <td>${p.doctor}</td>
      <td style="color:var(--muted);font-size:12px">${p.spec}</td>
      <td><span class="badge ${p.type === "emergency" ? "badge-em" : "badge-no"}">${p.type}</span></td>
      <td style="font-family:var(--mono);font-size:12px">${getWaitTime(i)} min</td>
      <td><button class="btn-ghost btn-sm btn-danger" onclick="cancelToken('${p.token}')">Cancel</button></td>
    </tr>
  `).join("");
}

function renderDoctors() {
  const all   = db_getAll();
  const avail = doctors.filter(d => d.status === "available").length;
  document.getElementById("docAvailCount").textContent = `${avail} available`;

  document.getElementById("doctorGrid").innerHTML = doctors.map((d, i) => {
    const current  = all.find(p => p.doctorId === d.id && p.status === "in-progress");
    const qCount   = all.filter(p => p.doctorId === d.id && p.status === "waiting").length;
    const served   = all.filter(p => p.doctorId === d.id && p.status === "done").length;
    const isBusy   = !!current;
    const statusBadge =
      d.status === "offline" ? '<span class="badge badge-off">Offline</span>' :
      isBusy                 ? '<span class="badge badge-busy">Busy</span>'   :
                               '<span class="badge badge-no">Available</span>';
    const availStyle   = d.status === "available" ? 'style="border-color:var(--green);color:var(--green)"' : "";
    const offlineStyle = d.status === "offline"   ? 'style="border-color:var(--red);color:var(--red)"'    : "";
    return `
      <div class="doc-card ${isBusy ? "busy" : ""} ${d.status === "offline" ? "offline" : ""}">
        <div class="doc-top">
          <div style="display:flex;align-items:center;gap:10px">
            <div class="doc-avatar">${d.initials}</div>
            <div><div class="doc-name">${d.name}</div><div class="doc-spec">${d.spec}</div></div>
          </div>
          ${statusBadge}
        </div>
        ${current ? `<div style="font-size:12px;color:var(--amber);margin-bottom:6px">Serving: ${current.name}</div>` : ""}
        <div class="doc-stats">
          <div class="doc-stat"><span>${served}</span>Served</div>
          <div class="doc-stat"><span>${qCount}</span>In Queue</div>
        </div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button class="btn-ghost btn-sm" style="flex:1;font-size:11px" ${availStyle} onclick="toggleDocStatus(${i},'available')">Available</button>
          <button class="btn-ghost btn-sm" style="flex:1;font-size:11px" ${offlineStyle} onclick="toggleDocStatus(${i},'offline')">Offline</button>
        </div>
      </div>`;
  }).join("");
}

function toggleDocStatus(i, status) {
  doctors[i].status = status;
  if (status === "offline") doctors[i].current = null;
  renderDoctors(); updateStats();
}

function renderHistory() {
  const search   = document.getElementById("histSearch").value.toLowerCase();
  const filter   = document.getElementById("histFilter").value;
  const all      = db_getAll();
  const history  = all.filter(p => p.status === "done" || p.status === "cancelled");
  const filtered = history.filter(p => {
    const matchText = p.name.toLowerCase().includes(search) || p.doctor.toLowerCase().includes(search);
    const matchType = filter === "all" || p.type === filter;
    return matchText && matchType;
  });

  const empty = document.getElementById("histEmpty");
  document.getElementById("histCount").textContent = `${filtered.length} record${filtered.length !== 1 ? "s" : ""}`;

  if (!filtered.length) { document.getElementById("historyTable").innerHTML = ""; empty.style.display = "block"; return; }
  empty.style.display = "none";

  document.getElementById("historyTable").innerHTML = filtered.reverse().map(p => `
    <tr>
      <td style="font-family:var(--mono);color:var(--accent)">${p.token}</td>
      <td style="font-weight:500">${p.name}</td>
      <td style="color:var(--muted)">${p.age}</td>
      <td>${p.problem}</td>
      <td>${p.doctor}</td>
      <td style="font-size:12px;color:var(--muted)">${p.spec}</td>
      <td><span class="badge ${p.type === "emergency" ? "badge-em" : p.type === "normal" ? "badge-no" : "badge-off"}">${p.type}</span></td>
      <td style="font-family:var(--mono);font-size:12px">${p.waitMins} min</td>
      <td style="font-size:12px;color:var(--muted)">${p.servedAt ? new Date(p.servedAt).toLocaleTimeString() : "—"}</td>
      <td><span class="badge ${p.status === "done" ? "badge-no" : "badge-off"}">${p.status === "done" ? "Served" : "Cancelled"}</span></td>
    </tr>
  `).join("");
}

function updateStats() {
  const all = db_getAll();
  document.getElementById("statTotal").textContent     = all.filter(p => p.status === "waiting" || p.status === "in-progress").length;
  document.getElementById("statEmergency").textContent = all.filter(p => p.type === "emergency" && (p.status === "waiting" || p.status === "in-progress")).length;
  document.getElementById("statServed").textContent    = all.filter(p => p.status === "done").length;
  document.getElementById("statDoctors").textContent   = doctors.filter(d => d.status === "available").length;
}

function showTab(tab, e) {
  document.querySelectorAll(".main").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach(el => el.classList.remove("active"));
  document.getElementById(`tab-${tab}`).classList.add("active");
  if (e && e.target) e.target.classList.add("active");
  if (tab === "doctors") renderDoctors();
  if (tab === "history") renderHistory();
}

// ── POLLING so index.html also updates if doctor page makes changes ──
let lastSnapshot = "";
function pollForUpdates() {
  const cur = localStorage.getItem(STORAGE_KEY) || "";
  if (cur !== lastSnapshot) { lastSnapshot = cur; renderQueue(); updateStats(); renderDoctors(); renderHistory(); }
}

// ── INIT ──────────────────────────────────────────────────
renderDoctors();
updateStats();
renderQueue();
lastSnapshot = localStorage.getItem(STORAGE_KEY) || "";
setInterval(pollForUpdates, 1000);
