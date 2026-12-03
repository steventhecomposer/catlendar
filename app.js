/* ============================================================
   CATLENDAR — UI controller (vanilla JS)
   Depends on catlendar.js (loaded first).
   ============================================================ */

const state = { step: 1, name: "", dob: "", breed: "moggie", indoor: true, genes: false };
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

/* ---------- Analytics ----------
   Vercel Web Analytics. Cookieless and no personal data leaves the page —
   we only ever send event names and a platform string. */
function track(name, data) {
  try { window.va && window.va("event", { name, data }); } catch (e) { /* never break the app */ }
}

/* ---------- Cat photo (entirely client-side) ----------
   The file is turned into an object URL and drawn locally. It is never
   uploaded, so there is no storage, no accounts and nothing to moderate. */
let catPhoto = null;      // HTMLImageElement, once decoded
let catPhotoUrl = null;   // object URL, revoked on replace

function clearPhoto() {
  if (catPhotoUrl) URL.revokeObjectURL(catPhotoUrl);
  catPhoto = null;
  catPhotoUrl = null;
  $("#photoPreview").classList.add("hidden");
  $("#photoEmpty").classList.remove("hidden");
  $("#photoInput").value = "";
}

$("#photoInput").onchange = (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) { toast("That's not an image 🙀"); return; }

  if (catPhotoUrl) URL.revokeObjectURL(catPhotoUrl);
  catPhotoUrl = URL.createObjectURL(file);

  const img = new Image();
  img.onload = () => {
    catPhoto = img;
    $("#photoImg").src = catPhotoUrl;
    $("#photoPreview").classList.remove("hidden");
    $("#photoEmpty").classList.add("hidden");
    track("photo_added");
  };
  img.onerror = () => { toast("Couldn't read that image 😿"); clearPhoto(); };
  img.src = catPhotoUrl;
};

$("#photoRemove").onclick = clearPhoto;

/* ---------- Breed grid ---------- */
function renderBreeds() {
  const grid = $("#breedGrid");
  grid.innerHTML = "";
  for (const [key, b] of Object.entries(BREEDS)) {
    const card = document.createElement("button");
    card.className = "breed-card bg-panel rounded-2xl px-1.5 py-3 text-center transition hover:-translate-y-1" +
      (key === state.breed ? " selected" : "");
    card.dataset.breed = key;
    card.innerHTML = `<div class="cat-art w-14 mx-auto">${catSVG(key)}</div>
      <div class="font-bold mt-2 text-xs sm:text-sm leading-tight">${b.label}</div>`;
    card.onclick = () => {
      state.breed = key;
      $$(".breed-card").forEach((c) => c.classList.toggle("selected", c.dataset.breed === key));
    };
    grid.appendChild(card);
  }
}

/* ---------- Step navigation ---------- */
function showStep(n) {
  state.step = n;
  $$(".step").forEach((s) => s.classList.toggle("active", +s.dataset.step === n));
}

function validateStep(n) {
  if (n === 1) {
    state.name = $("#catName").value.trim();
    if (!state.name) { $("#catName").focus(); return false; }
  }
  if (n === 2) {
    state.dob = $("#catDob").value;
    if (!state.dob) { $("#catDob").focus(); return false; }
  }
  return true;
}

$$(".next").forEach((btn) => btn.onclick = () => {
  if (!validateStep(state.step)) return;
  if (state.step === 1) track("started");   // committed a name = real intent
  showStep(state.step + 1);
});
$$(".back").forEach((btn) => btn.onclick = () => showStep(state.step - 1));

/* ---------- Vet-style age estimator ----------
   Teeth are the primary indicator vets use; lens haze (lenticular sclerosis)
   and iris atrophy only appear around 10+, so eyes act as a corroborator
   rather than a standalone signal. Months are midpoints of each band. */
const TEETH_BANDS = [
  { label: "Tiny, needle-sharp baby teeth", months: 3 },
  { label: "Bright white, nothing on them", months: 15 },
  { label: "A little tartar on the back ones", months: 42 },
  { label: "Yellowing, tartar you can see", months: 84 },
  { label: "Worn down, maybe one missing", months: 144 },
];

const EYE_BANDS = [
  { label: "Crystal clear and bright", adjust: 0.9 },
  { label: "Normal for their age", adjust: 1 },
  { label: "A faint bluish haze in the centre", adjust: 1.35 },
];

let estTeeth = null, estEyes = 1;

function optionButton(label, onPick) {
  const b = document.createElement("button");
  b.className = "est-opt text-left text-sm bg-card rounded-xl px-3 py-2 hover:bg-sky/20 border-2 border-transparent";
  b.textContent = label;
  b.onclick = () => { onPick(b); };
  return b;
}

function selectIn(container, chosen) {
  container.querySelectorAll(".est-opt").forEach((el) =>
    el.classList.toggle("selected", el === chosen));
}

function renderEstimator() {
  const t = $("#teethOpts"), e = $("#eyesOpts");
  TEETH_BANDS.forEach((band) => t.appendChild(optionButton(band.label, (btn) => {
    estTeeth = band.months; selectIn(t, btn); updateEstimate();
  })));
  EYE_BANDS.forEach((band) => e.appendChild(optionButton(band.label, (btn) => {
    estEyes = band.adjust; selectIn(e, btn); updateEstimate();
  })));
}

function estimatedMonths() {
  if (estTeeth === null) return null;
  // Kittens are dated by teeth alone — eye changes carry no signal that young.
  const months = estTeeth <= 6 ? estTeeth : estTeeth * estEyes;
  return Math.round(months);
}

function humanReadableAge(months) {
  if (months < 12) return `about ${months} months old`;
  const y = months / 12;
  return `about ${y < 2 ? y.toFixed(1) : Math.round(y)} year${Math.round(y) === 1 && y < 2 ? "" : "s"} old`;
}

function updateEstimate() {
  const m = estimatedMonths();
  if (m === null) return;
  $("#estResult").classList.remove("hidden");
  $("#estAge").textContent = humanReadableAge(m);
}

$("#estToggle").onclick = () => {
  const p = $("#estPanel");
  p.classList.toggle("hidden");
  $("#estToggle").textContent = p.classList.contains("hidden")
    ? "Don't know their birthday? Work it out →"
    : "Hide the estimator ↑";
};

$("#estApply").onclick = () => {
  const m = estimatedMonths();
  if (m === null) return;
  const d = new Date();
  d.setMonth(d.getMonth() - m);
  $("#catDob").value = d.toISOString().slice(0, 10);
  $("#estPanel").classList.add("hidden");
  $("#estToggle").textContent = "Don't know their birthday? Work it out →";
  toast("Estimated birthday set 🎂");
};

/* ---------- Tagline picker (matches current life stage) ---------- */
function taglineFor(human) {
  if (human < 12) return "A tiny chaos gremlin 😼";
  if (human < 18) return "Peak teenage attitude 🎸";
  if (human < 25) return "Young, wild & food-motivated 🍤";
  if (human < 30) return "Officially having a Quarter-Life Crisis 🪟";
  if (human < 45) return "Thriving in their prime 💅";
  if (human < 60) return "Deep in the Mid-Life Meowsis 🏎️";
  if (human < 75) return "Distinguished & delightfully demanding 👑";
  return "A legend. A treasure. A senior icon. 🥇";
}

/* ---------- Life stage + famous cat ---------- */
function renderStageAndFamous() {
  const { stage, nextStage, catAge, famous, lifeExp } = current;

  $("#stageEmoji").textContent = stage.emoji;
  $("#stageLabel").textContent = stage.label;
  $("#stageBlurb").textContent = `${state.name}: ${stage.blurb}`;

  if (nextStage) {
    const yrs = Math.max(0, nextStage.from - catAge);
    const when = yrs < 1 ? `${Math.round(yrs * 12)} months` : `${yrs.toFixed(1).replace(/\.0$/, "")} years`;
    $("#stageNext").textContent = `Next up: ${nextStage.label} ${nextStage.emoji} in about ${when}.`;
  } else {
    $("#stageNext").textContent = "The final and most prestigious stage. 🏆";
  }

  /* Longevity shown as progress toward the world record rather than a
     countdown against life expectancy — same data, no memento mori. */
  const pct = Math.min(100, (catAge / OLDEST_CAT_YEARS) * 100);
  $("#recordBar").style.width = `${Math.max(2, pct)}%`;
  $("#recordPct").textContent = `${pct.toFixed(1)}%`;
  $("#recordNote").textContent =
    `Creme Puff holds the record at ${OLDEST_CAT_YEARS}. Cats like ${state.name} typically reach around ${Math.round(lifeExp)}.`;

  $("#famousEmoji").textContent = famous.emoji;
  $("#famousText").innerHTML =
    `<strong>${famous.name}</strong> ${famous.fact}`;

  const z = current.zodiac;
  $("#zodiacEmoji").textContent = z.emoji;
  $("#zodiacName").textContent = `${state.name} is ${/^[AEIOU]/.test(z.name) ? "an" : "a"} ${z.name} cat ${z.symbol}`;
  $("#zodiacBlurb").textContent = z.blurb;
}

/* ---------- Compute + render output ---------- */
let current = null;

function finish() {
  const birth = new Date(state.dob + "T00:00:00");
  current = computeCat({
    name: state.name, birth, breed: state.breed,
    indoorOnly: $("#modIndoor").checked,
    neutered: $("#modNeutered").checked,
    healthyWeight: $("#modWeight").checked,
    longLivedParent: $("#modGenes").checked,
  });

  const humanR = Math.round(current.humanAge * 10) / 10;
  const b = current.breedInfo;

  // A real photo replaces the breed emoji when one was chosen.
  if (catPhoto) {
    $("#cardPhoto").src = catPhotoUrl;
    $("#cardPhoto").classList.remove("hidden");
    $("#cardEmoji").classList.add("hidden");
  } else {
    $("#cardPhoto").classList.add("hidden");
    $("#cardEmoji").classList.remove("hidden");
    $("#cardEmoji").innerHTML = catSVG(state.breed);
  }
  $("#cardName").textContent = state.name;
  $("#cardBreed").textContent = b.label;
  $("#cardHuman").textContent = humanR;
  $("#cardTag").textContent = taglineFor(current.humanAge);
  $("#cardReal").textContent =
    `${state.name} is ${current.catAge.toFixed(1)} cat years old today.`;

  renderTimeline(current.events);
  renderNextUp(current.events);
  renderLogTimeline(current);
  renderStageAndFamous();
  refreshSubscribeUI();

  track("completed", { breed: state.breed, photo: catPhoto ? "yes" : "no" });

  $("#onboard").classList.add("hidden");
  $("#loading").classList.add("hidden");
  $("#output").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderTimeline(events) {
  const now = new Date();
  const upcoming = events.filter((e) => e.date >= now).slice(0, 6);
  const list = $("#timeline");
  list.innerHTML = "";
  if (!upcoming.length) {
    list.innerHTML = `<li class="text-ink/50">No milestones in the near future — your cat is timeless. ✨</li>`;
    return;
  }
  for (const ev of upcoming) {
    const li = document.createElement("li");
    li.className = "flex gap-3 items-start bg-panel rounded-xl px-3 py-2";
    const when = ev.date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    // Strip the "Catlendar: Name — " prefix for a cleaner list.
    const title = ev.summary.replace(/^Catlendar:\s*/, "");
    li.innerHTML = `<span class="text-ink/50 text-xs font-bold whitespace-nowrap pt-1">${when}</span>
      <span class="font-semibold">${title}</span>`;
    list.appendChild(li);
  }
}

/* ---------- NEXT UP highlight ---------- */
function daysUntil(d) {
  return Math.max(0, Math.ceil((d - new Date()) / 86400000));
}

function countdownLabel(days) {
  if (days === 0) return "Today! 🎉";
  if (days === 1) return "Tomorrow!";
  if (days < 31) return `In ${days} days`;
  const m = Math.round(days / 30.4);
  if (days < 365) return `In ${m} month${m === 1 ? "" : "s"}`;
  const y = (days / 365.25).toFixed(1).replace(/\.0$/, "");
  return `In ${y} years`;
}

// Descriptions are "Name blurb\n\n(context)" — the first line is the fun part.
function blurbOf(ev) {
  return ev.description.split("\n")[0];
}

function renderNextUp(events) {
  const next = events.find((e) => e.date >= new Date());
  const box = $("#nextUp");
  if (!next) { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  $("#nextTitle").textContent = next.summary.replace(/^Catlendar:\s*/, "");
  $("#nextBlurb").textContent = blurbOf(next);
  $("#nextCountdown").textContent = countdownLabel(daysUntil(next.date));
  $("#nextDate").textContent = next.date.toLocaleDateString(undefined,
    { weekday: "short", year: "numeric", month: "long", day: "numeric" });
}

/* ---------- Logarithmic 5-year timeline ----------
   The x-axis is log-scaled in MONTHS from today, so the first
   ~7 months occupy half the width and the tail 4+ years compress.
   Keeps "what's coming soon" legible without dropping the horizon. */
const TL_YEARS = 5;
const TL_MAX_MONTHS = TL_YEARS * 12;

function logX(monthsFromNow) {
  const m = Math.max(0, monthsFromNow);
  return Math.log(1 + m) / Math.log(1 + TL_MAX_MONTHS);
}

function renderLogTimeline(data) {
  const { events, cat, catAge } = data;
  const now = new Date();
  const W = 1000, H = 300, PAD_L = 30, PAD_R = 30, BASE = 210, TOP = 60;
  const innerW = W - PAD_L - PAD_R;

  const horizon = new Date(now.getTime() + TL_YEARS * 365.25 * 86400000);
  const upcoming = events.filter((e) => e.date >= now && e.date <= horizon);

  const humanNow = catToHuman(catAge);
  const humanEnd = catToHuman(catAge + TL_YEARS);
  const yFor = (h) => BASE - ((h - humanNow) / (humanEnd - humanNow || 1)) * (BASE - TOP);

  // Aging curve sampled across the log-scaled axis.
  let curve = "";
  for (let i = 0; i <= 100; i++) {
    const frac = i / 100;
    // invert logX to get real months at this x fraction
    const months = Math.pow(1 + TL_MAX_MONTHS, frac) - 1;
    const h = catToHuman(catAge + months / 12);
    const x = PAD_L + frac * innerW;
    curve += `${i ? "L" : "M"}${x.toFixed(1)},${yFor(h).toFixed(1)}`;
  }

  // Year gridlines at their log positions.
  let grid = "";
  for (let y = 1; y <= TL_YEARS; y++) {
    const x = PAD_L + logX(y * 12) * innerW;
    grid += `<line x1="${x}" y1="${TOP - 20}" x2="${x}" y2="${BASE}" stroke="#ffffff14" stroke-width="1"/>
      <text x="${x}" y="${BASE + 26}" text-anchor="middle" font-size="15" fill="#8a8a86" font-weight="500">+${y}y</text>`;
  }

  // Milestone dots, labels staggered across 3 heights to reduce collisions.
  let dots = "";
  upcoming.forEach((ev, i) => {
    const months = (ev.date - now) / (86400000 * 30.4375);
    const x = PAD_L + logX(months) * innerW;
    const catAtEv = catAge + months / 12;
    const y = yFor(catToHuman(catAtEv));
    const lift = [34, 60, 86][i % 3];
    // The text font has no emoji glyphs — force the system emoji font or we get tofu.
    const EMOJI_FONT = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
    dots += `<g class="tl-dot" data-i="${i}" style="cursor:pointer">
      <line x1="${x}" y1="${y}" x2="${x}" y2="${y - lift + 12}" stroke="#a78bfa" stroke-width="2" opacity=".45"/>
      <circle cx="${x}" cy="${y - lift}" r="15" fill="#0d0d0d" stroke="#a78bfa" stroke-width="2.5"/>
      <text x="${x}" y="${y - lift + 6}" text-anchor="middle" font-size="16" font-family="${EMOJI_FONT}">${ev.icon || "🐾"}</text>
      <circle cx="${x}" cy="${y}" r="5.5" fill="#a78bfa"/>
      <circle cx="${x}" cy="${y}" r="14" fill="transparent"/>
    </g>`;
  });

  // min-width keeps dots finger-sized on phones; the container scrolls.
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="w-full" style="overflow:visible;min-width:620px">
    <defs><linearGradient id="fillGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#a78bfa" stop-opacity=".28"/>
      <stop offset="100%" stop-color="#a78bfa" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="lineGrad" gradientUnits="userSpaceOnUse" x1="${PAD_L}" y1="0" x2="${W - PAD_R}" y2="0">
      <stop offset="0%" stop-color="#57d9a3"/><stop offset="50%" stop-color="#a78bfa"/><stop offset="100%" stop-color="#5aa9ff"/>
    </linearGradient></defs>
    ${grid}
    <path d="${curve} L${W - PAD_R},${BASE} L${PAD_L},${BASE} Z" fill="url(#fillGrad)"/>
    <path d="${curve}" fill="none" stroke="url(#lineGrad)" stroke-width="2.5" stroke-linecap="round"/>
    <line x1="${PAD_L}" y1="${TOP - 20}" x2="${PAD_L}" y2="${BASE}" stroke="#f2f2f0" stroke-width="1" opacity=".3" stroke-dasharray="4 4"/>
    <text x="${PAD_L}" y="${BASE + 26}" text-anchor="start" font-size="15" fill="#a78bfa" font-weight="800">today</text>
    ${dots}
  </svg>`;

  const host = $("#logTimeline");
  host.innerHTML = svg;

  // Tap a dot -> detail panel.
  host.querySelectorAll(".tl-dot").forEach((g) => {
    g.onclick = () => {
      const ev = upcoming[+g.dataset.i];
      const d = $("#tlDetail");
      d.classList.remove("hidden");
      d.innerHTML = `<div class="font-bold">${ev.summary.replace(/^Catlendar:\s*/, "")}</div>
        <div class="text-ink/70 mt-1">${blurbOf(ev)}</div>
        <div class="text-accent font-bold mt-2">${countdownLabel(daysUntil(ev.date))} · ${
          ev.date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}</div>`;
    };
  });

  if (!upcoming.length) {
    host.innerHTML = `<p class="text-ink/50 py-6 text-center">No milestones in the next 5 years — pure uninterrupted napping. 😴</p>`;
  }
}

/* A deliberate pause before the reveal, long enough to actually read the
   fact it carries. The bar makes the wait feel bounded rather than stuck. */
const REVEAL_MS = 5000;

function startReveal() {
  const pool = BREED_FACTS[state.breed]
    ? [BREED_FACTS[state.breed], ...CAT_FACTS]
    : CAT_FACTS;
  $("#loadFact").textContent = pool[Math.floor(Math.random() * pool.length)];

  $("#onboard").classList.add("hidden");
  $("#loading").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });

  // Restart the fill: drop the class, force a synchronous reflow so the
  // browser sees the change, then re-add it. No reliance on rAF timing.
  const bar = $("#loadBar");
  bar.classList.remove("filling");
  void bar.offsetWidth;
  bar.style.animationDuration = `${REVEAL_MS}ms`;
  bar.classList.add("filling");

  setTimeout(finish, REVEAL_MS);
}

$("#finishBtn").onclick = startReveal;

// Skip = accept the defaults rather than answering. Same destination.
$("#skipBtn").onclick = startReveal;

/* ---------- Live subscription feed ----------
   The feed URL carries everything needed to rebuild the calendar, so the
   server can keep generating new events long after the user forgets about us. */
function feedParams() {
  const p = new URLSearchParams({
    n: state.name,
    d: state.dob,
    b: state.breed,
    i: $("#modIndoor").checked ? "1" : "0",
    s: $("#modNeutered").checked ? "1" : "0",
    w: $("#modWeight").checked ? "1" : "0",
    g: $("#modGenes").checked ? "1" : "0",
  });
  return p.toString();
}

function feedHttpUrl() {
  return `${window.location.origin}/api/calendar?${feedParams()}`;
}

// webcal:// makes Apple Calendar / Outlook offer to subscribe directly.
function feedWebcalUrl() {
  return `webcal://${window.location.host}/api/calendar?${feedParams()}`;
}

function refreshSubscribeUI() {
  $("#subBtn").href = feedWebcalUrl();

  /* Count what actually happens over the next 12 months. Using the
     instantaneous rate here would over-claim badly for kittens: they gain
     20 human years/yr for a couple of months, but only 15 across the whole
     first year, because the curve flattens partway through. */
  const gained = humanYearsGainedOver(current.catAge, 1);
  const birthdays = Math.round(gained);
  const days = 365.25 / gained;

  let every;
  if (days < 45) every = `every ${Math.round(days)} days`;
  else if (days < 75) every = `every ${Math.round(days / 7)} weeks`;
  else every = `every ${Math.round(days / 30.44)} months`;

  $("#paceLine").textContent =
    `${state.name} gains a human year ${every} — that's ${birthdays} in the next 12 months. Get every one.`;
}

$("#subBtn").onclick = () => track("subscribed", { method: "webcal" });

$("#copyFeed").onclick = async () => {
  track("subscribed", { method: "copy_link" });
  try {
    await navigator.clipboard.writeText(feedHttpUrl());
    toast("Feed link copied 🔗");
  } catch (e) {
    toast("Couldn't copy — try the subscribe button");
  }
};

/* ---------- .ics download ---------- */
$("#dlBtn").onclick = () => {
  track("ics_downloaded");
  const ics = generateICS(current.cat);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${state.name.replace(/\s+/g, "_")}_catlendar.ics`;
  a.click();
  URL.revokeObjectURL(url);
};

/* ---------- Shareable Cat Card (canvas -> PNG) ---------- */
function drawCard() {
  const c = $("#shareCanvas");
  const ctx = c.getContext("2d");
  const W = 1080, H = 1080;

  // Near-black card with the three stem colours
  ctx.fillStyle = "#060606";
  ctx.fillRect(0, 0, W, H);
  const stems = ctx.createLinearGradient(180, 0, W - 180, 0);
  stems.addColorStop(0, "#57d9a3");
  stems.addColorStop(0.5, "#a78bfa");
  stems.addColorStop(1, "#5aa9ff");
  ctx.fillStyle = stems;
  ctx.fillRect(0, 0, W, 8);

  ctx.textAlign = "center";
  ctx.fillStyle = "#f2f2f0";

  const b = current.breedInfo;
  const humanR = Math.round(current.humanAge * 10) / 10;

  // The photo needs more headroom than the emoji, so the name/breed
  // baselines shift down a touch when one is present.
  let nameY = 380;
  if (catPhoto) {
    drawCircularPhoto(ctx, catPhoto, W / 2, 200, 118);
    nameY = 415;
  } else {
    ctx.drawImage(CAT_IMAGES[state.breed], W / 2 - 110, 55, 220, 238);
  }

  ctx.fillStyle = "#f2f2f0";
  ctx.font = "300 90px 'Helvetica Neue', Helvetica, sans-serif";
  ctx.fillText(state.name, W / 2, nameY);

  ctx.font = "600 44px 'Helvetica Neue', Helvetica, sans-serif";
  ctx.fillText(b.label, W / 2, nameY + 60);

  // Star sign — a second, shareable identity line under the breed.
  const z = current.zodiac;
  ctx.font = "600 40px 'Helvetica Neue', Helvetica, sans-serif";
  ctx.fillStyle = "rgba(242,242,240,0.8)";
  ctx.fillText(`${z.symbol} ${z.name} cat`, W / 2, nameY + 118);
  ctx.fillStyle = "#f2f2f0";

  ctx.font = "200 270px 'Helvetica Neue', Helvetica, sans-serif";
  ctx.fillStyle = stems;
  ctx.fillText(String(humanR), W / 2, 720);

  ctx.fillStyle = "#f2f2f0";
  ctx.font = "400 32px 'Helvetica Neue', Helvetica, sans-serif";
  ctx.fillText("HUMAN-EQUIVALENT YEARS", W / 2, 780);

  // Tagline pill
  const tag = taglineFor(current.humanAge);
  ctx.font = "700 46px 'Helvetica Neue', Helvetica, sans-serif";
  const tw = ctx.measureText(tag).width;
  ctx.fillStyle = "rgba(242,242,240,0.1)";
  roundRect(ctx, W / 2 - tw / 2 - 40, 850, tw + 80, 90, 45);
  ctx.fill();
  ctx.fillStyle = "#f2f2f0";
  ctx.fillText(tag, W / 2, 910);

  ctx.font = "600 38px 'Helvetica Neue', Helvetica, sans-serif";
  ctx.fillStyle = "#8a8a86";
  ctx.fillText("🐱 made with Catlendar · bySteven.org", W / 2, 1020);
}

/* Cover-fit the photo into a circle, cropping the overflow rather than
   squashing it, then ring it in white so it reads against the card. */
function drawCircularPhoto(ctx, img, cx, cy, r) {
  const scale = Math.max((r * 2) / img.naturalWidth, (r * 2) / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

$("#shareBtn").onclick = async () => {
  track("shared", { platform: "cat_card" });
  drawCard();
  const c = $("#shareCanvas");
  c.toBlob(async (blob) => {
    const file = new File([blob], `${state.name}_catcard.png`, { type: "image/png" });
    // Prefer native share sheet on mobile; fall back to download.
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `${state.name}'s Cat Card`,
          text: `${state.name} is ${Math.round(current.humanAge)} in human years! 🐱` });
        return;
      } catch (e) { /* user cancelled -> fall through to download */ }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${state.name.replace(/\s+/g, "_")}_catcard.png`;
    a.click();
    URL.revokeObjectURL(url);
  }, "image/png");
};

/* ---------- Social sharing ----------
   Each button opens the platform's own composer, pre-filled. The user
   still confirms the post on their side — nothing is auto-published.
   Instagram has no web share intent, so we hand over the card image. */
function shareUrl() {
  return window.location.origin + window.location.pathname;
}

function shareText() {
  const h = Math.round(current.humanAge * 10) / 10;
  return `${state.name} is ${h} in human years — ${taglineFor(current.humanAge)}\n\nFind out your cat's human age with Catlendar 🐱`;
}

function toast(msg) {
  const t = document.createElement("div");
  t.className = "fixed bottom-6 left-1/2 -translate-x-1/2 bg-ink text-night font-bold px-5 py-3 rounded-full shadow-xl z-50";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

async function shareToInstagram() {
  drawCard();
  $("#shareCanvas").toBlob(async (blob) => {
    const file = new File([blob], `${state.name}_catcard.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: shareText() });
        return;
      } catch (e) { /* cancelled */ }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${state.name.replace(/\s+/g, "_")}_catcard.png`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Card saved — post it to your story ✨");
  }, "image/png");
}

$$(".shareBtn").forEach((btn) => btn.onclick = async () => {
  if (!current) return;
  const kind = btn.dataset.share;
  track("shared", { platform: kind });
  const url = shareUrl();
  const text = shareText();

  if (kind === "copy") {
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      toast("Link copied! 🔗");
    } catch (e) {
      toast("Couldn't copy — try the other buttons");
    }
    return;
  }

  if (kind === "instagram") return shareToInstagram();

  const targets = {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(text + "\n" + url)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`,
  };
  window.open(targets[kind], "_blank", "noopener,noreferrer");
});

/* ---------- Restart ---------- */
$("#restart").onclick = () => {
  $("#output").classList.add("hidden");
  $("#loading").classList.add("hidden");
  $("#onboard").classList.remove("hidden");
  showStep(1);
};

/* ---------- Init ---------- */
renderBreeds();
renderEstimator();
