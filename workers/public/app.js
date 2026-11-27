const $ = (s) => document.querySelector(s);
const listEl = $("#list");
const statsEl = $("#stats");
const metaEl = $("#meta");

function fmtUsd(n) {
  return "$" + n.toLocaleString("en-US");
}

function countdown(deadline) {
  if (!deadline) return "No deadline published";
  const ms = new Date(deadline).getTime() - Date.now();
  if (ms < 0) return "Ended";
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  if (d > 0) return `${d}d ${h}h left`;
  return `${h}h left`;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function card(o) {
  const soon = o.deadline && (new Date(o.deadline).getTime() - Date.now()) / 86400000 <= 3
    && new Date(o.deadline).getTime() > Date.now();
  const badges = [
    o.isNew ? '<span class="badge new">NEW</span>' : "",
    soon ? '<span class="badge soon">ENDING SOON</span>' : "",
    o.seeded ? '<span class="badge seed">seed data</span>' : "",
    o.stale ? '<span class="badge stale">source stale</span>' : "",
  ].join(" ");
  return `<article class="card">
    <div class="card-head">
      <div>
        <h2><a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.title)}</a></h2>
        <div class="org">${esc(o.organizer)} · ${esc(o.source)} · ${esc(o.category)}</div>
      </div>
      <div class="ev" title="$${o.evRaw} per entrant per difficulty point">
        <div class="ev-num">${o.evScore}</div><div class="ev-label">EV / 100</div>
      </div>
    </div>
    <div class="facts">
      <span>🏆 ${fmtUsd(o.prizeUsd)} <small>(${esc(o.prizeNote)})</small></span>
      <span>👥 ${o.participantsKnown ? o.participants.toLocaleString() : "unknown"}</span>
      <span>⏳ ${countdown(o.deadline)}</span>
      <span>🎯 difficulty ${o.difficulty}/5</span>
    </div>
    <p class="verdict">${esc(o.verdict)} <small>(${o.verdictSource === "llm" ? "LLM" : "heuristic"})</small></p>
    <div class="card-foot">${badges}<span class="tags">${o.tags.map(esc).map((t) => "#" + t).join(" ")}</span></div>
  </article>`;
}

async function load() {
  const q = $("#q").value.trim();
  const source = $("#source").value;
  const sort = $("#sort").value;
  const endingSoon = $("#endingSoon").checked ? "1" : "";
  const newOnly = $("#newOnly").checked ? "1" : "";
  const params = new URLSearchParams({ sort, ...(q && { q }), ...(source && { source }), ...(endingSoon && { endingSoon }), ...(newOnly && { newOnly }) });
  const res = await fetch("/api/opportunities?" + params.toString());
  const data = await res.json();
  const fresh = data.opportunities.filter((o) => o.isNew).length;
  statsEl.innerHTML = `<strong>${data.count}</strong> opportunities · <strong>${fresh}</strong> new in the last 7 days · ranked by EV`;
  listEl.innerHTML = data.count === 0
    ? "<p class='empty'>No opportunities match. Try clearing the filters.</p>"
    : data.opportunities.map(card).join("");
  const stale = Object.entries(data.meta?.perSource || {}).filter(([, v]) => !v.ok).map(([k]) => k);
  metaEl.textContent = `Last refresh: ${new Date(data.generatedAt).toLocaleString()} · ` +
    (stale.length ? `Stale sources: ${stale.join(", ")} (seed data shown for those).` : "All sources fresh.");
}

async function refreshNow() {
  const btn = $("#refreshBtn");
  btn.disabled = true;
  btn.textContent = "Refreshing…";
  try {
    await fetch("/api/refresh", { method: "POST" });
    await load();
  } finally {
    btn.disabled = false;
    btn.textContent = "↻ Refresh now";
  }
}

let debounce;
for (const id of ["q", "source", "sort", "endingSoon", "newOnly"]) {
  document.getElementById(id).addEventListener("input", () => {
    clearTimeout(debounce);
    debounce = setTimeout(load, 200);
  });
}
$("#refreshBtn").addEventListener("click", refreshNow);
load();
