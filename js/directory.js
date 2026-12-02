// Only the customer's browser knows the matching row before customer approval.
function ticket() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
function setupDirectory(ws, p) {
  if (p.role !== "Customer") return p;
  const names = [
    "Pia Santos",
    "Jon Reyes",
    "Noel Cruz",
    "Lena San Juan",
    "Andy Ramos",
    "Maya Rivera",
    "Nico Garcia",
    "Toni Flores",
    "Dan Lim",
    "Mika Chan",
    "Pat Salazar",
    "Ari Castro",
    "Kaye Gomez",
    "Robin Lopez",
    "Emil Tan",
    "Ava Rojas",
    "Dani Ong",
    "Eli Santiago",
    "Luca Perez",
    "Kris Lee",
    "Nina Yu",
    "Kai Mendoza",
    "Jules Co",
    "Tess Chua",
  ];
  const ref = () =>
    "AC-" +
    crypto
      .getRandomValues(new Uint32Array(1))[0]
      .toString(36)
      .toUpperCase()
      .padStart(7, "0");
  const last = names.map((n) => n.slice(n.indexOf(" ") + 1));
  for (let i = last.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint16Array(1))[0] % (i + 1);
    [last[i], last[j]] = [last[j], last[i]];
  }
  const rows = names.map((n, i) => ({
    name: n.split(" ")[0] + " " + last[i],
    id: ticket(),
    ref: ref(),
    tail: String(1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000)),
  }));
  const r = {
    id: ticket(),
    name: p.name,
    ref: ref(),
    tail: (p.callback || "").slice(-4),
  };
  ws.myRow = r;
  rows.push(r);
  return {
    role: "Customer",
    name: "Unverified customer",
    consent: p.consent,
    rows: rows.sort((a, b) => a.name.localeCompare(b.name)),
  };
}
function readIntro(p, ws) {
  const profile = cleanProfile(p);
  if (profile?.role === "Customer") {
    if (!Array.isArray(p.rows) || p.rows.length > 64) return null;
    ws.rows = p.rows
      .filter(
        (r) =>
          r &&
          typeof r.name === "string" &&
          /^[a-f0-9]{16}$/.test(r.id) &&
          typeof r.ref === "string",
      )
      .map((r) => ({
        id: r.id,
        name: r.name.slice(0, 48),
        ref: r.ref.slice(0, 20),
        tail: String(r.tail || "").slice(-4),
      }));
    return {
      ...profile,
      name: "Unverified customer",
      city: "",
      callback: "",
      concern: "",
    };
  }
  return profile;
}
function lookupPanel() {
  return `<section class="panel"><div class="eyebrow gray">CUSTOMER DIRECTORY</div><h3>Identify your caller</h3><p>Ask for their practice name and a second detail. Search the training accounts, then ask the customer to confirm the match.</p>${button("Search accounts", "openDirectory()", "", "search")}<p role="status">${esc(active.lookupNote || "No account linked.")}</p></section>`;
}
function openDirectory() {
  if (!live || active.role !== "Agent" || live.phase !== "connected")
    return toast("Connect the call before searching.");
  show(
    `<div class="eyebrow gray">ACCOUNT LOOKUP</div><h2>Search accounts</h2><label class="field">Name, callback ending or account ID<input id="directory-q" autocomplete="off" oninput="directoryResults(this.value)" placeholder="Search training accounts"></label><div id="directory-results" class="directory-results"></div></div>`,
  );
  directoryResults("");
  $("#directory-q").focus();
}
function directoryResults(q) {
  const rows = (live.ws.rows || []).filter((r) =>
    [r.name, r.ref, r.tail]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  $("#directory-results").innerHTML =
    `<small>${rows.length} matching accounts</small>` +
    rows
      .map(
        (r) =>
          `<div class="lookup-row"><span><b>${esc(r.name)}</b><small>${esc(r.ref)} · ${r.tail ? "Callback ending " + esc(r.tail) : "No callback supplied"}</small></span>${button("Select", `requestAccount('${r.id}')`)}</div>`,
      )
      .join("");
}
function requestAccount(id) {
  if (live?.phase !== "connected" || active.verified || active.role !== "Agent")
    return;
  live.pending = id;
  signal(live, { t: "lookup", id });
  active.lookupNote = "Waiting for customer confirmation.";
  closeModal();
  render();
}
function confirmationBox() {
  const r = live?.request;
  return r
    ? `<section class="panel confirm-account"><div class="eyebrow gray">AGENT REQUEST</div><h3>Is this your account?</h3><p>${esc(r.name)} · ${esc(r.ref)}. Confirming releases your fictional contact details to the agent.</p><div class="actions">${r.id === live.ws.myRow?.id ? button("Confirm my account", "answerLookup(true)", "orange") : ""}${button("Not my account / decline", "answerLookup(false)")}</div></section>`
    : "";
}
function answerLookup(accept) {
  const r = live?.request;
  if (!r || live.phase !== "connected" || active.role !== "Customer") return;
  const yes = accept && r.id === live.ws.myRow?.id;
  signal(live, { t: "lookup-result", id: r.id, profile: yes ? live.me : null });
  live.request = null;
  active.verified = !!yes;
  render();
}
function handleLookup(l, m) {
  if (l.phase !== "connected" || active.verified) return;
  if (m.t === "lookup" && active.role === "Customer") {
    const row = l.ws.publicProfile.rows.find((r) => r.id === m.id);
    if (row) {
      l.request = row;
      render();
      toast("Your agent requested account confirmation.");
    }
  }
  if (
    m.t === "lookup-result" &&
    active.role === "Agent" &&
    m.id === l.pending
  ) {
    const row = l.ws.rows.find((r) => r.id === m.id),
      p = cleanProfile(m.profile);
    l.pending = null;
    if (row && p?.role === "Customer" && p.name === row.name) {
      active.partner = p;
      active.verified = true;
      active.accountRef = row.ref;
      active.logs.push({
        from: "Case update",
        text: "Customer confirmed the account match.",
      });
    } else
      active.lookupNote = "Match declined. Check the details and search again.";
    render();
  }
}
