"use strict";

const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  drop: '<path d="M12 2.5c-2.5 4-7.5 8.7-7.5 13.1a7.5 7.5 0 0 0 15 0C19.5 11.2 14.5 6.5 12 2.5Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m3 0h3m-9 3h3"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  pulse: '<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  hospital: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M10 7h4m-2-2v4m-5 4h2m6 0h2m-10 3h2m6 0h2m-6 5v-4h2v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  list: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  heart: '<path d="M20.8 8.5c0 4.7-8.8 10.5-8.8 10.5S3.2 13.2 3.2 8.5a4.6 4.6 0 0 1 8.8-2 4.6 4.6 0 0 1 8.8 2Z"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || ""}</svg>`;
const pages = [
  ["overview", "Overview", "grid"], ["donors", "Donor directory", "users"],
  ["recipients", "Recipient records", "list"], ["requests", "Blood requests", "drop"], ["appointments", "Appointments", "calendar"],
  ["centers", "Donation centers", "pin"], ["learn", "Learn & eligibility", "book"]
];
const groups = ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−", "Not specified"];
const content = document.querySelector("#content");
const dialog = document.querySelector("#form-dialog");
const form = document.querySelector("#action-form");
let state = null;
let page = "overview";
let formKind = "";
let toastTimer;
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const byId = (table, id) => state[table].find(row => row.id === Number(id));
const localDay = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const dateLabel = value => {
  if (!value) return "—";
  const d = new Date(value + "T12:00:00");
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(undefined, {month:"short", day:"numeric", year:"numeric"});
};
const timeLabel = value => {
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2,"0")} ${h < 12 ? "AM" : "PM"}`;
};
const badge = status => `<span class="status ${esc(status.toLowerCase())}">${esc(status)}</span>`;
const pill = group => `<span class="group-pill">${esc(group)}</span>`;
const action = (name, label, extra = "") => `<button class="button primary" data-action="${name}" ${extra}>${icon("plus")} ${label}</button>`;
const link = (target, label) => `<a class="text-link" href="#${target}">${label} ${icon("arrow")}</a>`;
function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3000);
}
async function api(path, method = "GET", data) {
  if (window.lifeSaversDemo) return window.lifeSaversDemo.request(path, method, data);
  const res = await fetch(path, {method, headers: data ? {"Content-Type":"application/json"} : {}, body: data ? JSON.stringify(data) : undefined});
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || "Unable to complete the action.");
  return result;
}
async function refresh() {
  state = await api("/api/state");
  render();
}
function nav() {
  const make = ([id, label, glyph]) => `<a href="#${id}" class="nav-link ${id === page ? "active" : ""}" ${id === page ? 'aria-current="page"' : ""}>${icon(glyph)}${label}</a>`;
  document.querySelector("#main-nav").innerHTML = pages.slice(0, 5).map(make).join("");
  document.querySelector("#resource-nav").innerHTML = pages.slice(5).map(make).join("");
  document.querySelector("#current-page").textContent = pages.find(p => p[0] === page)[1];
}
function heroArt() {
  return `<div class="hero-art" aria-hidden="true"><svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="dropFill" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff3e8"/><stop offset=".48" stop-color="#ffb8b4"/><stop offset="1" stop-color="#f47b84"/></linearGradient>
      <linearGradient id="ringFill" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffd4ce" stop-opacity=".25"/><stop offset="1" stop-color="#ffb0bb" stop-opacity=".03"/></linearGradient>
      <filter id="dropShadow"><feGaussianBlur stdDeviation="8"/></filter>
    </defs>
    <circle cx="225" cy="132" r="113" fill="url(#ringFill)"/>
    <g fill="none" stroke="#ffd5d4" stroke-width="1" opacity=".38">
      <circle cx="225" cy="132" r="83"/><circle cx="225" cy="132" r="105"/>
      <circle cx="225" cy="132" r="128"/><circle cx="225" cy="132" r="151"/>
      <ellipse cx="225" cy="132" rx="163" ry="57" transform="rotate(-24 225 132)"/>
    </g>
    <ellipse cx="229" cy="219" rx="48" ry="8" fill="#780d2a" opacity=".32" filter="url(#dropShadow)"/>
    <path d="M225 47c-13 24-49 58-49 93a49 49 0 0 0 98 0c0-35-36-69-49-93Z" fill="url(#dropFill)"/>
    <path d="M190 141c0-17 10-34 20-48" fill="none" stroke="#fff3e8" stroke-width="5" stroke-linecap="round" opacity=".65"/>
    <path d="M197 143h16l7-16 10 30 8-15h17" fill="none" stroke="#b82442" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <g fill="#ffd9d3"><circle cx="119" cy="73" r="4"/><circle cx="332" cy="89" r="4"/><circle cx="309" cy="208" r="3"/><circle cx="139" cy="190" r="3"/></g>
    <g stroke="#ffe3dc" stroke-width="2" stroke-linecap="round" opacity=".85"><path d="M315 42v12m-6-6h12M116 139v10m-5-5h10"/></g>
  </svg></div>`;
}
function metric(glyph, value, label, tone) {
  return `<article class="metric"><div class="metric-top"><span class="metric-icon ${tone}">${icon(glyph)}</span></div><div class="metric-value">${value}</div><div class="metric-label">${label}</div></article>`;
}
function appointmentItem(a) {
  const donor = byId("donors", a.donor_id), center = byId("centers", a.center_id);
  return `<div class="list-item"><span class="list-icon">${icon("calendar")}</span><div><strong>${esc(donor?.name)}</strong><small>${dateLabel(a.day)} · ${timeLabel(a.time)}</small><small>${esc(center?.name)}</small></div></div>`;
}
function overview() {
  const open = state.requests.filter(r => r.status === "Open");
  const upcoming = state.appointments.filter(a => a.status === "Scheduled" && a.day >= localDay()).sort((a,b) => (a.day+a.time).localeCompare(b.day+b.time));
  const rows = [...state.requests].sort((a,b) => b.created_at.localeCompare(a.created_at) || b.id-a.id).slice(0,4).map(r => `<tr><td><strong>${esc(r.hospital)}</strong><small>${esc(r.city)}</small></td><td>${pill(r.blood_group)}</td><td>${badge(r.status)}</td></tr>`).join("");
  return `<section class="hero"><div class="hero-copy"><div class="hero-kicker">${icon("pulse")} COMMUNITY DONOR NETWORK</div>
    <h1>Every donation matters.</h1><p>Coordinate donors, donation visits and blood requests in one community workspace.</p>
    <div class="hero-actions"><a class="button light" href="#donors">Explore donors ${icon("arrow")}</a><button class="button ghost-light" data-action="book">Book a visit</button></div></div>${heroArt()}</section>
    <div class="section-heading"><div><h2>At a glance</h2><p>Live summary of this demo workspace</p></div></div>
    <section class="metrics" aria-label="Workspace statistics">
    ${metric("drop",open.length,"Open requests","")}
    ${metric("calendar",upcoming.length,"Scheduled visits","peach")}
    ${metric("users",state.donors.length,"Registered donors","purple")}
    ${metric("pin",state.centers.length,"Donation centers","blue")}</section>
    <div class="dashboard-grid"><section class="panel"><div class="panel-head"><h2>Blood requests</h2>${link("requests","View all")}</div>
    <div class="table-wrap"><table><thead><tr><th>Hospital</th><th>Group</th><th>Status</th></tr></thead><tbody>${rows || '<tr><td colspan="3">No requests yet.</td></tr>'}</tbody></table></div></section>
    <section class="panel"><div class="panel-head"><h2>Upcoming visits</h2>${link("appointments","View all")}</div>
    ${upcoming.slice(0,3).map(appointmentItem).join("") || '<p class="empty">No upcoming visits.</p>'}</section></div>`;
}
function heading(title, subtitle, button = "") {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div>${button}</div>`;
}
function groupOptions(selected = "") {
  return groups.map(g => `<option value="${esc(g)}" ${g === selected ? "selected" : ""}>${esc(g)}</option>`).join("");
}
function donorsPage() {
  return heading("Donor directory","Browse registered sample donors by name, city or reported group.", action("register","Register donor")) +
    `<p class="notice">Group information is self-reported. A blood service must verify suitability and compatibility.</p>
    <section class="panel"><div class="toolbar"><input id="donor-search" aria-label="Search donors" placeholder="Search name or city…">
    <select id="group-filter" aria-label="Filter by blood group"><option value="">All groups</option>${groupOptions()}</select></div>
    <div class="table-wrap"><table><thead><tr><th>Donor</th><th>City</th><th>Group</th><th>Actions</th></tr></thead><tbody id="donor-rows"></tbody></table></div></section>`;
}
function donorRows() {
  const query = document.querySelector("#donor-search").value.toLowerCase().trim();
  const group = document.querySelector("#group-filter").value;
  const rows = state.donors.filter(d => (d.name+" "+d.city).toLowerCase().includes(query) && (!group || d.blood_group === group));
  document.querySelector("#donor-rows").innerHTML = rows.map(d => `<tr><td><strong>${esc(d.name)}</strong><small>Registered ${dateLabel(d.created_at)}</small></td><td>${esc(d.city)}</td><td>${pill(d.blood_group)}</td><td class="actions-cell">
    <button class="small-action" data-action="history" data-id="${d.id}">History</button><button class="small-action" data-action="book" data-id="${d.id}">Book</button></td></tr>`).join("") || '<tr><td colspan="4">No donors match your search.</td></tr>';
}
function requestsPage() {
  const rows = [...state.requests].sort((a,b) => b.id-a.id).map(r => `<tr><td><strong>${esc(r.hospital)}</strong><small>${esc(r.city)} · ${dateLabel(r.created_at)}</small></td><td>${pill(r.blood_group)}</td><td>${r.units}</td><td>${badge(r.status)}</td><td class="actions-cell">${r.status === "Open" ? `<button class="small-action" data-action="request-status" data-id="${r.id}" data-status="Fulfilled">Fulfill</button><button class="small-action" data-action="request-status" data-id="${r.id}" data-status="Closed">Close</button>` : "—"}</td></tr>`).join("");
  return heading("Blood requests","Track requests recorded by participating hospitals.",action("request","New request")) +
    `<p class="notice">Requests are coordination records. Clinical teams must verify all blood products and arrangements.</p>
    <section class="panel table-wrap"><table><thead><tr><th>Hospital</th><th>Group</th><th>Units</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No requests yet.</td></tr>'}</tbody></table></section>`;
}
function recipientsPage() {
  const rows = state.recipients.map(r => `<tr><td><strong>${esc(r.label)}</strong><small>Registered ${dateLabel(r.created_at)}</small></td>
    <td>${esc(r.hospital)}</td><td>${esc(r.city)}</td><td>${state.requests.filter(q => q.recipient_id === r.id).length}</td>
    <td><button class="small-action" data-action="request-recipient" data-id="${r.id}">New request</button></td></tr>`).join("");
  return heading("Recipient records","Track fictional recipient references linked to hospital requests.",action("recipient","Register recipient")) +
    `<p class="notice">Use a fictional case reference only. Do not enter patient names or medical details.</p>
    <section class="panel table-wrap"><table><thead><tr><th>Reference</th><th>Hospital</th><th>City</th><th>Requests</th><th>Action</th></tr></thead><tbody>${rows || '<tr><td colspan="5">No recipients yet.</td></tr>'}</tbody></table></section>`;
}
function appointmentsPage() {
  const rows = [...state.appointments].sort((a,b) => (b.day+b.time).localeCompare(a.day+a.time)).map(a => `<tr>
    <td><strong>${esc(byId("donors",a.donor_id)?.name)}</strong><small>${esc(byId("centers",a.center_id)?.name)}</small></td>
    <td>${dateLabel(a.day)}<small>${timeLabel(a.time)}</small></td><td>${badge(a.status)}</td><td class="actions-cell">${a.status === "Scheduled" ? `<button class="small-action" data-action="appointment-status" data-id="${a.id}" data-status="Completed">Complete</button><button class="small-action" data-action="appointment-status" data-id="${a.id}" data-status="Cancelled">Cancel</button>` : "—"}</td></tr>`).join("");
  return heading("Appointments","Manage scheduled visits and completed donation records.",action("book","Book a visit")) +
    `<section class="panel table-wrap"><table><thead><tr><th>Donor / center</th><th>Visit</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No visits yet.</td></tr>'}</tbody></table></section>`;
}
function centersPage() {
  return heading("Donation centers","Search the sample directory by center name or city.") +
    `<section class="panel"><div class="toolbar"><input id="center-search" aria-label="Search centers" placeholder="Search center or city…"></div></section>
    <div class="cards-grid" id="center-cards" style="margin-top:16px"></div>`;
}
function centerCards() {
  const query = document.querySelector("#center-search").value.toLowerCase().trim();
  const centers = state.centers.filter(c => (c.name+" "+c.city).toLowerCase().includes(query));
  document.querySelector("#center-cards").innerHTML = centers.map(c => `<article class="panel info-card"><span class="metric-icon blue">${icon("pin")}</span>
    <h3>${esc(c.name)}</h3><p>${esc(c.address)}, ${esc(c.city)}</p><p>${icon("clock")} ${esc(c.hours)}</p>
    <button class="button secondary" data-action="book-center" data-id="${c.id}">Book a visit ${icon("arrow")}</button></article>`).join("") || '<p class="empty">No centers match your search.</p>';
}
const questions = [
  ["Who confirms whether you can donate?", ["The blood service", "This demo checklist"], 0],
  ["What should you do before visiting a center?", ["Confirm the appointment with the center", "Assume the listing is a confirmed booking"], 0],
  ["Where should personal health questions go?", ["A public donor listing", "The donation service"], 1]
];
function learnPage() {
  return heading("Learn & eligibility","Explore the donation process and review the next steps.") +
    `<div class="learn-grid"><section class="panel learn-body"><span class="metric-icon">${icon("book")}</span><h2 style="margin-top:14px">Donation basics</h2>
    <p>Blood donation services collect donations for use in patient care. The service explains the available donation types and assesses each donor.</p>
    <ol><li>Find a local donation service and ask about appointments.</li><li>Review the service’s eligibility information and discuss questions privately with its staff.</li><li>Attend the visit and follow the instructions provided by the service.</li></ol>
    <p><a class="text-link" href="https://www.who.int/campaigns/world-blood-donor-day/who-can-give-blood" target="_blank" rel="noopener noreferrer">WHO donor information ↗</a></p></section>
    <section class="panel learn-body"><h2>Eligibility learning quiz</h2><p class="subtle-label">This checks your understanding of the process. It cannot determine eligibility.</p>
    <form id="quiz-form">${questions.map(([q,opts],i) => `<div class="quiz-question"><strong>${i+1}. ${q}</strong>${opts.map((o,j) => `<label class="quiz-option"><input type="radio" name="q${i}" value="${j}" required>${o}</label>`).join("")}</div>`).join("")}
    <button class="button primary" type="submit">Check answers</button><div class="quiz-result" id="quiz-result" role="status"></div></form></section></div>`;
}
function render() {
  if (!state) return;
  nav();
  const views = {overview, donors:donorsPage, recipients:recipientsPage, requests:requestsPage, appointments:appointmentsPage, centers:centersPage, learn:learnPage};
  content.innerHTML = views[page]();
  if (page === "donors") {
    donorRows();
    document.querySelector("#donor-search").addEventListener("input", donorRows);
    document.querySelector("#group-filter").addEventListener("change", donorRows);
  }
  if (page === "centers") {
    centerCards();
    document.querySelector("#center-search").addEventListener("input", centerCards);
  }
}
function route() {
  const next = location.hash.slice(1);
  page = pages.some(p => p[0] === next) ? next : "overview";
  document.querySelector("#sidebar").classList.remove("open");
  document.querySelector("#menu-toggle").setAttribute("aria-expanded","false");
  render();
}
function field(label, name, type = "text", attrs = "") {
  return `<label>${label}<input name="${name}" type="${type}" required ${attrs}></label>`;
}
function selectField(label, name, options) {
  return `<label>${label}<select name="${name}" required>${options}</select></label>`;
}
function recordOptions(table, selected) {
  return state[table].map(r => `<option value="${r.id}" ${r.id === Number(selected) ? "selected" : ""}>${esc(r.name)}</option>`).join("");
}
function openForm(kind, id) {
  if (!state) return;
  formKind = kind;
  let title, fields, submit;
  if (kind === "register") {
    title = "Register a donor"; submit = "Register donor";
    fields = field("Display name","name","text",'maxlength="60" placeholder="e.g. Sam R."') +
      field("City","city","text",'maxlength="60" placeholder="e.g. Chennai"') + selectField("Reported blood group","blood_group",groupOptions("Not specified"));
  } else if (kind === "recipient") {
    title = "Register a recipient reference"; submit = "Register recipient";
    fields = field("Fictional case reference","label","text",'maxlength="60" placeholder="e.g. Case LS-003"') +
      field("Hospital or center","hospital","text",'maxlength="100"') + field("City","city","text",'maxlength="60"');
  } else if (kind === "request" || kind === "request-recipient") {
    title = "New blood request"; submit = "Create request";
    formKind = "request";
    const recipient = kind === "request-recipient" ? byId("recipients",id) : null;
    const recipientOptions = '<option value="">No linked reference</option>' + state.recipients.map(r => `<option value="${r.id}" ${r.id === recipient?.id ? "selected" : ""}>${esc(r.label)}</option>`).join("");
    fields = `<label>Recipient reference<select name="recipient_id">${recipientOptions}</select></label>` +
      field("Hospital or center","hospital","text",`maxlength="100" value="${esc(recipient?.hospital || "")}"`) +
      field("City","city","text",`maxlength="60" value="${esc(recipient?.city || "")}"`) +
      `<div class="form-row">${selectField("Requested group","blood_group",groupOptions())}${field("Units","units","number",'min="1" max="100" value="1"')}</div>`;
  } else {
    title = "Book a donation visit"; submit = "Schedule visit"; formKind = "book";
    fields = selectField("Donor","donor_id",recordOptions("donors",kind === "book" ? id : null)) +
      selectField("Donation center","center_id",recordOptions("centers",kind === "book-center" ? id : null)) +
      `<div class="form-row">${field("Date","day","date",`min="${localDay()}"`)}${field("Time","time","time")}</div>` +
      '<p class="subtle-label">This records a demo visit. Confirm real appointments with the center.</p>';
  }
  document.querySelector("#dialog-title").textContent = title;
  form.innerHTML = fields + `<p class="form-error" role="alert"></p><div class="form-actions"><button type="button" class="button secondary" data-action="dismiss">Cancel</button><button type="submit" class="button primary">${submit}</button></div>`;
  dialog.showModal();
}
function history(id) {
  const donor = byId("donors",id);
  if (!donor) return;
  const visits = state.appointments.filter(a => a.donor_id === donor.id && a.status === "Completed").sort((a,b) => b.day.localeCompare(a.day));
  formKind = "";
  document.querySelector("#dialog-title").textContent = donor.name + " · History";
  form.innerHTML = (visits.map(appointmentItem).join("") || '<p class="subtle-label">No completed donations recorded.</p>') +
    '<div class="form-actions"><button type="button" class="button secondary" data-action="dismiss">Close</button></div>';
  dialog.showModal();
}
document.addEventListener("click", async event => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const kind = el.dataset.action;
  if (["register","recipient","request","request-recipient","book","book-center"].includes(kind)) openForm(kind,el.dataset.id);
  else if (kind === "dismiss") dialog.close();
  else if (kind === "history") history(el.dataset.id);
  else if (kind === "request-status" || kind === "appointment-status") {
    el.disabled = true;
    try {
      const table = kind === "request-status" ? "requests" : "appointments";
      await api(`/api/${table}/${el.dataset.id}`,"PATCH",{status:el.dataset.status});
      await refresh(); showToast(`Marked ${el.dataset.status.toLowerCase()}.`);
    } catch (err) { showToast(err.message); el.disabled = false; }
  }
});
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!formKind) return;
  const data = Object.fromEntries(new FormData(form));
  const table = formKind === "register" ? "donors" : formKind === "recipient" ? "recipients" : formKind === "request" ? "requests" : "appointments";
  for (const key of ["units","donor_id","center_id"]) if (key in data) data[key] = Number(data[key]);
  if ("recipient_id" in data) data.recipient_id = data.recipient_id ? Number(data.recipient_id) : null;
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    await api(`/api/${table}`,"POST",data);
    dialog.close();
    location.hash = table;
    page = table; await refresh(); showToast("Record saved.");
  } catch (err) { form.querySelector(".form-error").textContent = err.message; }
  finally { submit.disabled = false; }
});
document.addEventListener("submit", event => {
  if (event.target.id !== "quiz-form") return;
  event.preventDefault();
  const answers = new FormData(event.target);
  const correct = questions.filter((q,i) => Number(answers.get(`q${i}`)) === q[2]).length;
  document.querySelector("#quiz-result").textContent = `${correct} of ${questions.length} correct. Confirm eligibility with your local blood service.`;
});
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
document.querySelector("#menu-toggle").addEventListener("click", event => {
  const open = document.querySelector("#sidebar").classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(open));
});
document.querySelector("#today").innerHTML = icon("calendar") + new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
window.addEventListener("hashchange", route);
route();
refresh().catch(err => { content.innerHTML = `<p class="notice">${esc(err.message)} Reload to try again.</p>`; });
