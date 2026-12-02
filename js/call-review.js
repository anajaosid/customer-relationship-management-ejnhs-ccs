// Audio and review metadata stay in this browser's IndexedDB. No recording upload.
let reviewDB,
  reviewURLs = [];
function dbOpen() {
  return (reviewDB ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(
      "ejnhs-review:" + new URL(".", location.href).pathname,
      1,
    );
    req.onupgradeneeded = () => {
      for (const s of ["log", "audio"]) req.result.createObjectStore(s);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));
}
async function reviewTx(stores, mode, fn) {
  const db = await dbOpen();
  return new Promise((ok, no) => {
    const tx = db.transaction(stores, mode);
    const q = fn(tx);
    tx.oncomplete = () => ok(q?.result);
    tx.onabort = tx.onerror = () =>
      no(tx.error || Error("Storage unavailable"));
  });
}
function logPut(v) {
  return reviewTx(["log"], "readwrite", (t) =>
    t.objectStore("log").put(v, v.key),
  );
}
function reviewShelf() {
  return `<section class="panel settings-section"><div class="eyebrow gray">LOCAL CALL LOG</div><h3>Recordings & call log</h3><p>Saved in this browser only. Download a copy for your teacher before clearing browser data. Deleting here does not erase your partner’s copy or a download.</p><div id="review-list" aria-live="polite">Loading call log…</div></section>`;
}
function clearReviewURLs() {
  reviewURLs.splice(0).forEach((u) => URL.revokeObjectURL(u));
}
async function loadReviews() {
  const el = $("#review-list");
  if (!el) return;
  try {
    const rows = await reviewTx(["log"], "readonly", (t) =>
      t.objectStore("log").getAll(),
    );
    if (!el.isConnected) return;
    el.innerHTML =
      rows
        .sort((a, b) => b.at - a.at)
        .map(
          (r) =>
            `<article class="review-row"><small>${esc(new Date(r.at).toLocaleString())} · ${esc(r.role)} copy · Agent: ${esc(r.agent || "Training agent")} · ${duration(r.seconds || 0)}</small><h4>${esc(r.title)}</h4><p>${esc(r.state === "In progress" && r.key !== live?.log?.key ? "Interrupted before save" : r.state)}</p><div class="actions">${r.audio ? button("Play recording", `reviewAudio('${r.key}',false)`) + button("Download", `reviewAudio('${r.key}',true)`) : ""}${r.key === live?.log?.key && !live.committed && !live.saveFailed ? "" : button("Delete", `confirmDeleteReview('${r.key}')`)}</div><div id="play-${r.key}"></div></article>`,
        )
        .join("") || "<p>No calls saved on this device yet.</p>";
  } catch {
    el.textContent = "Local storage is unavailable in this browser.";
  }
}
async function reviewAudio(key, download) {
  try {
    const blob = await reviewTx(["audio"], "readonly", (t) =>
      t.objectStore("audio").get(key),
    );
    if (!blob) throw Error();
    const url = URL.createObjectURL(blob);
    reviewURLs.push(url);
    if (download) {
      const a = document.createElement("a");
      a.href = url;
      a.download = `CCS-call-${key}.${blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm"}`;
      a.click();
    } else {
      const a = document.createElement("audio");
      a.controls = true;
      a.src = url;
      $("#play-" + key).replaceChildren(a);
      a.play().catch(() => {});
    }
  } catch {
    toast("This recording could not be opened.");
  }
}
function confirmDeleteReview(key) {
  show(
    `<h2>Delete this call?</h2><p>This permanently removes the saved call log and its recording from this browser.</p></div><div class="dialog-footer">${button("Keep call", "closeModal()")}${button("Delete recording & log", `deleteReview('${key}')`, "dark")}</div>`,
  );
}
async function deleteReview(key) {
  try {
    await reviewTx(["audio", "log"], "readwrite", (t) => {
      t.objectStore("audio").delete(key);
      t.objectStore("log").delete(key);
    });
    closeModal();
    clearReviewURLs();
    await loadReviews();
    toast("Call removed from this device.");
  } catch {
    toast("Delete failed. Please try again.");
  }
}
function voiceEngine(l) {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    const c = new C();
    l.ctx = c;
    l.mix = c.createMediaStreamDestination();
    l.gain = c.createGain();
    l.gain.gain.value = 2;
    l.limiter = c.createDynamicsCompressor();
    l.limiter.threshold.value = -9;
    l.limiter.ratio.value = 8;
    l.gain.connect(l.limiter).connect(c.destination);
    l.boost = 2;
    c.resume().catch(() => {});
    c.onstatechange = () => {
      if (live === l && !l.reviewEnded && l.remoteStream) {
        $("#remote").volume =
          c.state === "running" && l.remoteNode ? 0.0001 : 1;
        maybeRecord(l);
      }
    };
  } catch {}
}
function setBoost(n) {
  if (live?.gain) {
    live.boost = Number(n);
    live.gain.gain.setTargetAtTime(live.boost, live.ctx.currentTime, 0.025);
    live.ctx.resume().catch(() => {});
  }
}
function wireSources(l) {
  if (!l.ctx) return;
  for (const [key, stream] of [
    ["local", l.stream],
    ["remote", l.remoteStream],
  ]) {
    if (!stream?.getAudioTracks().length || l[key + "Bound"] === stream)
      continue;
    try {
      l[key + "Node"]?.disconnect();
      const node = l.ctx.createMediaStreamSource(stream);
      node.connect(l.mix);
      if (key === "remote") node.connect(l.gain);
      l[key + "Node"] = node;
      l[key + "Bound"] = stream;
    } catch {}
  }
}
function receiveAudio(l, stream) {
  const el = $("#remote");
  l.remoteStream = stream;
  wireSources(l);
  el.muted = false;
  el.volume = l.remoteNode && l.ctx.state === "running" ? 0.0001 : 1;
  el.srcObject = stream;
  el.play().catch(() => toast("Tap Play partner audio to enable playback."));
  maybeRecord(l);
}
function bothConsent(l) {
  return l.me.consent === true && active?.partner?.consent === true;
}
function connectedReview(l) {
  if (!l.log) {
    l.log = {
      key: ticket(),
      role: active.role,
      agent: participant("Agent")?.name,
      title: D[active.id].issue,
      at: Date.now(),
      seconds: 0,
      state: "In progress",
    };
    logPut({ ...l.log }).catch(() =>
      toast("Call log storage unavailable on this device."),
    );
    l.agreed = bothConsent(l);
  }
  wireSources(l);
  maybeRecord(l);
}
function recordingLabel(l) {
  return l.rec?.state === "recording"
    ? "● Recording on this device"
    : l.recError ||
        (!l.agreed ? "Not recording" : "Waiting for both audio inputs");
}
function refreshRecordBadge(l) {
  const b = $("#rec-badge");
  if (b && live === l) b.textContent = recordingLabel(l);
}
function maybeRecord(l) {
  if (!l.log || l.reviewEnded || !l.agreed || l.rec || l.recError) return;
  if (!window.MediaRecorder || !l.ctx) {
    l.recError = "Recording unsupported";
    refreshRecordBadge(l);
    return;
  }
  if (l.ctx.state !== "running" || !l.remoteNode || !l.localNode) return;
  try {
    const type = [
      "audio/webm;codecs=opus",
      "audio/mp4",
      "audio/ogg;codecs=opus",
    ].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(
      l.mix.stream,
      type ? { mimeType: type } : undefined,
    );
    l.parts = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) l.parts.push(e.data);
    };
    rec.onstop = () => saveEndedReview(l);
    rec.onerror = () => {
      l.recError = "Recording interrupted";
      refreshRecordBadge(l);
    };
    rec.start(1000);
    l.rec = rec;
    refreshRecordBadge(l);
  } catch {
    l.recError = "Recording unavailable";
    refreshRecordBadge(l);
  }
}
async function saveEndedReview(l) {
  if (!l.reviewEnded || l.savedReview || !l.log) return;
  l.savedReview = true;
  const blob = l.parts?.length
    ? new Blob(l.parts, { type: l.rec.mimeType })
    : null;
  const row = {
    ...l.log,
    seconds: Math.max(0, Math.round((l.reviewEnd - l.log.at) / 1000)),
    state: blob
      ? l.recError
        ? "Partial recording"
        : "Recorded call"
      : l.recError ||
        (!l.agreed
          ? "Not recorded · no mutual consent"
          : "Not recorded · audio inputs unavailable"),
    audio: !!blob,
  };
  try {
    await reviewTx(["log", "audio"], "readwrite", (t) => {
      t.objectStore("log").put(row, row.key);
      if (blob) t.objectStore("audio").put(blob, row.key);
    });
    l.committed = true;
    loadReviews();
    toast(
      blob
        ? "Recording saved on this device. Open Settings to review it."
        : "Call log saved on this device.",
    );
  } catch {
    l.saveFailed = true;
    loadReviews();
    toast("Could not save call. Check available device storage.");
  }
  l.parts = [];
}
function finishReview(l) {
  if (!l || l.reviewEnded) return;
  l.reviewEnded = true;
  l.reviewEnd = Date.now();
  if (l.rec && l.rec.state !== "inactive") l.rec.stop();
  else saveEndedReview(l);
  l.ctx?.close().catch(() => {});
  if (l.mix) l.mix.stream.getTracks().forEach((t) => t.stop());
}

window.addEventListener("beforeunload", (e) => {
  if (live?.rec && !live.committed) {
    e.preventDefault();
    e.returnValue = "";
  }
});
