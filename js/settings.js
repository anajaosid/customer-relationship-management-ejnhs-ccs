// Preferences are local to this browser. Joining a room uses the creator's case.
const deskPrefsKey = "ejnhs-practice-prefs";
function readDeskPrefs() {
  const raw = load(deskPrefsKey, {}) || {};
  return {
    cases: Array.from({ length: 6 }, (_, i) =>
      D[raw.cases?.[i]]?.desk === i ? Number(raw.cases[i]) : i,
    ),
    voice: raw.voice === "shared" ? "shared" : "classic",
  };
}
let practicePrefs;
function chosenCases() {
  return practicePrefs.cases.map((id) => D[id]);
}
function setDeskCase(desk, id) {
  if (D[id]?.desk !== desk) return;
  practicePrefs.cases[desk] = id;
  const ok = save(deskPrefsKey, practicePrefs);
  render();
  if (ok) toast("Case selected for " + D[id].name + ".");
  const pick = document.getElementById("deskpick-" + desk);
  pick?.focus({ preventScroll: true });
}
function setVoiceMethod(method) {
  practicePrefs.voice = method === "shared" ? "shared" : "classic";
  if (save(deskPrefsKey, practicePrefs))
    toast("Voice preference saved for new rooms.");
}
function settingsPage() {
  return (
    head(
      "WORKSPACE",
      "Settings",
      "Choose the practice case for each desk. Changes apply to new sessions on this device.",
    ) +
    reviewShelf() +
    `<section class="panel desk-settings"><div class="eyebrow gray">SCENARIO SELECTION</div><h3>Cases on your practice floor</h3><p>Six industry desks, three cases each. A room invitation always opens the creator’s exact case.</p><div class="case-settings-grid">${chosenCases()
      .map(
        (d) =>
          `<div class="desk-setting"><div class="row" style="gap:10px">${tile(d)}<b>${d.name}</b></div><label class="field">Practice case<select id="deskpick-${d.desk}" onchange="setDeskCase(${d.desk},Number(this.value))">${D.filter(
            (x) => x.desk === d.desk,
          )
            .map(
              (x) =>
                `<option value="${x.id}" ${x.id === d.id ? "selected" : ""}>${esc(x.issue)}</option>`,
            )
            .join(
              "",
            )}</select></label><span class="tag">${d.direction}</span> <small>${d.level} · ${d.time} min</small><p>${esc(d.summary)}</p><div class="actions">${button("Create room", `startLive(${d.id})`, "", "plus")}${button("Practice solo", `beginSolo(${d.id})`, "", "play")}</div></div>`,
      )
      .join("")}</div></section>
 <section class="panel settings-section"><div class="eyebrow gray">LIVE PRACTICE</div><h3>Voice connection</h3><label class="field">For rooms you create<select onchange="setVoiceMethod(this.value)"><option value="classic" ${practicePrefs.voice === "classic" ? "selected" : ""}>PeerJS call · automatic fallback</option><option value="shared" ${practicePrefs.voice === "shared" ? "selected" : ""}>Use the room’s existing connection</option></select></label><p>Use the same public HTTPS site, even on different Wi-Fi or mobile data. Direct links are tried with STUN; restrictive networks may need a working TURN relay. No camera is requested.</p>${button("Test relay on this device", "testRelay(this)", "", "wifi")}<p class="relay-result" role="status"></p></section>
 <section class="panel settings-section"><div class="eyebrow gray">PROJECT CREDITS</div><h3>Created by</h3><dl class="team-list"><div><dt>Backend development</dt><dd>Sid Anajao</dd></div><div><dt>UI design</dt><dd>Luiggie Placiente</dd></div><div><dt>Planning & testing</dt><dd>Cley Urbano</dd></div></dl></section>`
  );
}
