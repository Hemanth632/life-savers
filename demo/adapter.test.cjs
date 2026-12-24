const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(__dirname + "/adapter.js", "utf8");

function workspace() {
  const values = new Map();
  const window = {LIFE_SAVERS_SEED: {
    donors:[{id:1, name:"Demo A", city:"Chennai", blood_group:"O+", created_at:0}],
    recipients:[], centers:[{id:1, name:"Demo Center"}], requests:[], appointments:[]
  }};
  const localStorage = {getItem:k => values.get(k), setItem:(k,v) => values.set(k,v)};
  vm.runInNewContext(source, {window, localStorage, document:{addEventListener() {}}});
  return {api:window.lifeSaversDemo, values};
}

test("registration persists and state is returned as a copy", () => {
  const {api, values} = workspace();
  const result = api.request("/api/donors", "POST", {name:"Demo B", city:"Chennai", blood_group:"A+"});
  assert.equal(result.id, 2);
  const snapshot = api.request("/api/state");
  snapshot.donors[0].name = "Changed";
  assert.equal(api.request("/api/state").donors[0].name, "Demo A");
  assert.equal(values.size, 1);
});

test("recipient requests and status changes", () => {
  const {api} = workspace();
  const recipient = api.request("/api/recipients", "POST", {label:"Case 1", city:"Chennai", hospital:"Demo Hospital"});
  const request = api.request("/api/requests", "POST", {recipient_id:recipient.id, hospital:"Demo Hospital", city:"Chennai", blood_group:"O+", units:2});
  api.request("/api/requests/" + request.id, "PATCH", {status:"Fulfilled"});
  assert.equal(api.request("/api/state").requests[0].status, "Fulfilled");
  assert.throws(() => api.request("/api/requests/" + request.id, "PATCH", {status:"Open"}));
});

test("appointments reject duplicates and can be completed", () => {
  const {api} = workspace();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 2);
  const day = [tomorrow.getFullYear(), String(tomorrow.getMonth()+1).padStart(2,"0"), String(tomorrow.getDate()).padStart(2,"0")].join("-");
  const booking = {donor_id:1, center_id:1, day, time:"10:30"};
  const result = api.request("/api/appointments", "POST", booking);
  assert.throws(() => api.request("/api/appointments", "POST", booking));
  api.request("/api/appointments/" + result.id, "PATCH", {status:"Completed"});
  assert.equal(api.request("/api/state").appointments[0].status, "Completed");
});
