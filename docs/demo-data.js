window.LIFE_SAVERS_SEED = {"donors": [{"id": 1, "name": "Aanya R.", "city": "Chennai", "blood_group": "O+", "created_at": -19}, {"id": 2, "name": "Arjun M.", "city": "Chennai", "blood_group": "A+", "created_at": -18}, {"id": 3, "name": "Meera S.", "city": "Bengaluru", "blood_group": "B+", "created_at": -17}, {"id": 4, "name": "Kabir D.", "city": "Chennai", "blood_group": "AB+", "created_at": -16}, {"id": 5, "name": "Diya K.", "city": "Coimbatore", "blood_group": "O−", "created_at": -15}, {"id": 6, "name": "Rohan P.", "city": "Bengaluru", "blood_group": "A+", "created_at": -14}, {"id": 7, "name": "Nisha V.", "city": "Chennai", "blood_group": "B−", "created_at": -13}, {"id": 8, "name": "Ishaan T.", "city": "Coimbatore", "blood_group": "O+", "created_at": -12}], "recipients": [{"id": 1, "label": "Case LS-001", "city": "Chennai", "hospital": "City General Hospital", "created_at": 0}, {"id": 2, "label": "Case LS-002", "city": "Bengaluru", "hospital": "Sunrise Medical Centre", "created_at": -1}], "centers": [{"id": 1, "name": "Central Donation Centre", "city": "Chennai", "address": "12 Community Road, Central District", "hours": "Mon–Sat · 9:00 AM–5:00 PM"}, {"id": 2, "name": "Marina Community Blood Bank", "city": "Chennai", "address": "48 Seaside Avenue, Marina District", "hours": "Mon–Fri · 8:30 AM–4:30 PM"}, {"id": 3, "name": "Greenfield Donation Centre", "city": "Bengaluru", "address": "7 Park Road, Greenfield District", "hours": "Mon–Sat · 9:00 AM–6:00 PM"}, {"id": 4, "name": "Riverbank Blood Centre", "city": "Coimbatore", "address": "21 River Road, Riverside District", "hours": "Mon–Fri · 9:00 AM–5:00 PM"}], "requests": [{"id": 1, "hospital": "City General Hospital", "city": "Chennai", "blood_group": "O+", "units": 4, "status": "Open", "created_at": 0, "recipient_id": 1}, {"id": 2, "hospital": "Sunrise Medical Centre", "city": "Bengaluru", "blood_group": "A+", "units": 2, "status": "Open", "created_at": -1, "recipient_id": 2}, {"id": 3, "hospital": "Parkside Hospital", "city": "Coimbatore", "blood_group": "B+", "units": 3, "status": "Open", "created_at": -2, "recipient_id": null}, {"id": 4, "hospital": "Harbour Hospital", "city": "Chennai", "blood_group": "AB+", "units": 2, "status": "Fulfilled", "created_at": -5, "recipient_id": null}], "appointments": [{"id": 1, "donor_id": 1, "center_id": 1, "day": 1, "time": "10:30", "status": "Scheduled"}, {"id": 2, "donor_id": 3, "center_id": 3, "day": 2, "time": "14:00", "status": "Scheduled"}, {"id": 3, "donor_id": 2, "center_id": 2, "day": 3, "time": "11:00", "status": "Scheduled"}, {"id": 4, "donor_id": 1, "center_id": 2, "day": -35, "time": "09:30", "status": "Completed"}, {"id": 5, "donor_id": 4, "center_id": 1, "day": -42, "time": "10:00", "status": "Completed"}]};
// Browser-only data for the public demo. All changes stay in this browser.
(() => {
  "use strict";
  const key = "life-savers-interactive-demo-v1";
  const groups = ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−", "Not specified"];
  const clone = value => JSON.parse(JSON.stringify(value));
  const dayString = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
  function seed() {
    const data = clone(window.LIFE_SAVERS_SEED);
    for (const rows of Object.values(data)) for (const row of rows) {
      for (const field of ["created_at", "day"]) if (typeof row[field] === "number") {
        const d = new Date();
        d.setDate(d.getDate() + row[field]);
        row[field] = dayString(d);
      }
    }
    return data;
  }
  let state;
  try { state = JSON.parse(localStorage.getItem(key) || "null"); } catch (_) {}
  if (!state || !["donors","recipients","centers","requests","appointments"].every(t => Array.isArray(state[t]))) state = seed();
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch (_) {}
  }
  function text(data, field, limit = 100) {
    if (typeof data[field] !== "string" || !data[field].trim() || data[field].trim().length > limit)
      throw new Error("Enter a valid " + field.replaceAll("_", " ") + ".");
    return data[field].trim();
  }
  function group(data) {
    if (!groups.includes(data.blood_group)) throw new Error("Choose a listed blood group.");
    return data.blood_group;
  }
  function insert(table, row) {
    const id = Math.max(0, ...state[table].map(r => r.id)) + 1;
    state[table].push({id, ...row});
    save();
    return {id};
  }
  function request(path, method = "GET", data = {}) {
    if (path === "/api/state" && method === "GET") return clone(state);
    const parts = path.split("/").filter(Boolean);
    const table = parts[1], id = Number(parts[2]);
    const today = dayString(new Date());
    if (method === "POST" && table === "donors") {
      return insert(table, {name:text(data,"name",60), city:text(data,"city",60), blood_group:group(data), created_at:today});
    }
    if (method === "POST" && table === "recipients") {
      return insert(table, {label:text(data,"label",60), city:text(data,"city",60), hospital:text(data,"hospital"), created_at:today});
    }
    if (method === "POST" && table === "requests") {
      if (!Number.isInteger(data.units) || data.units < 1 || data.units > 100) throw new Error("Units must be a whole number from 1 to 100.");
      if (data.recipient_id != null && !state.recipients.some(r => r.id === data.recipient_id)) throw new Error("Choose an existing recipient record.");
      return insert(table, {hospital:text(data,"hospital"), city:text(data,"city",60), blood_group:group(data), units:data.units,
        recipient_id:data.recipient_id ?? null, status:"Open", created_at:today});
    }
    if (method === "POST" && table === "appointments") {
      if (!state.donors.some(r => r.id === data.donor_id)) throw new Error("Choose an existing donor.");
      if (!state.centers.some(r => r.id === data.center_id)) throw new Error("Choose an existing center.");
      const day = text(data,"day",10), time = text(data,"time",5);
      const moment = new Date(day + "T" + time + ":00");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time) || !Number.isFinite(moment.getTime()) || moment <= new Date())
        throw new Error("Choose a valid future appointment.");
      if (state.appointments.some(r => r.donor_id === data.donor_id && r.day === day && r.time === time && r.status === "Scheduled"))
        throw new Error("This donor already has an appointment at that time.");
      return insert(table, {donor_id:data.donor_id, center_id:data.center_id, day, time, status:"Scheduled"});
    }
    if (method === "PATCH" && ["requests","appointments"].includes(table)) {
      const row = state[table].find(r => r.id === id);
      const allowed = table === "requests" ? {Open:["Fulfilled","Closed"]} : {Scheduled:["Completed","Cancelled"]};
      if (!row || !(allowed[row.status] || []).includes(data.status)) throw new Error("That status change is not available.");
      row.status = data.status;
      save();
      return {id};
    }
    throw new Error("Unknown operation.");
  }
  window.lifeSaversDemo = {request};
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelector("#reset-demo")?.addEventListener("click", () => {
      if (!confirm("Reset the sample records in this browser?")) return;
      state = seed();
      save();
      location.hash = "overview";
      location.reload();
    });
  });
})();
