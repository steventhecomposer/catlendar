/* ============================================================
   CATLENDAR — core engine
   Pure functions, no DOM. Everything runs in the browser.
   ============================================================ */

const DAY_MS = 86400000;
const YEAR_DAYS = 365.25;

/* ------------------------------------------------------------
   1) NON-LINEAR AGING
   Piecewise model based on the brief:
     0.0–0.5 cat yr  -> 0..12  human yr  (fast kittenhood)
     0.5–1.0 cat yr  -> 12..15 human yr
     1.0–2.0 cat yr  -> 15..24 human yr
     2.0+    cat yr  -> +4 human yr per cat yr (health/breed modified)
   `slope` defaults to 4 and is nudged by modifiers.
   ------------------------------------------------------------ */
function catToHuman(catYears, slope = 4) {
  if (catYears <= 0) return 0;
  if (catYears <= 0.5) return 24 * catYears;            // 0 -> 12
  if (catYears <= 1)   return 12 + (catYears - 0.5) * 6; // 12 -> 15
  if (catYears <= 2)   return 15 + (catYears - 1) * 9;   // 15 -> 24
  return 24 + (catYears - 2) * slope;                    // 24 + ...
}

/* Inverse: given a target HUMAN age, what CAT age reaches it?
   Used to place milestone events on real calendar dates. */
function humanToCat(humanYears, slope = 4) {
  if (humanYears <= 0)  return 0;
  if (humanYears <= 12) return humanYears / 24;
  if (humanYears <= 15) return 0.5 + (humanYears - 12) / 6;
  if (humanYears <= 24) return 1 + (humanYears - 15) / 9;
  return 2 + (humanYears - 24) / slope;
}

/* Modifiers gently reshape the 3+ slope and life expectancy.
   Lower slope = ages slower = longer projected life. */
/* Weightings are scaled from the 2024 VetCompass UK life-table study
   (Teng et al., J Feline Med Surg) — ~8,000 cats. Effect sizes there are in
   years of life expectancy; we express them here as a gentler/steeper aging
   slope, keeping their relative magnitudes. Neutering is the largest single
   factor, so it moves the needle most. */
function slopeFromModifiers({
  indoorOnly = true,
  neutered = true,
  healthyWeight = true,
  longLivedParent = false,
  breedFactor = 1,
} = {}) {
  let slope = 4;
  if (neutered) slope -= 0.35;        // ~+1.07 yr life expectancy
  if (indoorOnly) slope -= 0.25;      // fewer trauma/infection deaths
  if (healthyWeight) slope -= 0.15;   // lifespan falls either side of ideal
  if (longLivedParent) slope -= 0.2;  // heritable longevity
  slope *= breedFactor;               // crossbreds outlive purebreds
  return Math.max(3.0, Math.min(4.6, slope));
}

/* ------------------------------------------------------------
   2) BREED ARCHETYPES
   breedFactor <1 ages slower (longer life), >1 slightly faster.
   emoji is used in the visual matcher grid + cat card.
   ------------------------------------------------------------ */
const BREEDS = {
  shorthair: { label: "Domestic Shorthair", emoji: "🐱", breedFactor: 0.98, lifeExp: 16 },
  persian:   { label: "Fluffy Persian",     emoji: "😺", breedFactor: 1.04, lifeExp: 14 },
  siamese:   { label: "Sleek Siamese",      emoji: "🐈", breedFactor: 0.95, lifeExp: 18 },
  tabby:     { label: "Chonky Tabby",       emoji: "🐈‍⬛", breedFactor: 1.02, lifeExp: 15 },
};

/* ------------------------------------------------------------
   3) HELPERS
   ------------------------------------------------------------ */
function catAgeYearsAt(birth, when = new Date()) {
  return (when - birth) / (DAY_MS * YEAR_DAYS);
}

function addCatYears(birth, catYears) {
  return new Date(birth.getTime() + catYears * YEAR_DAYS * DAY_MS);
}

function fmtHuman(h) {
  return Math.round(h * 10) / 10;
}

/* ------------------------------------------------------------
   4) EVENT MODEL
   Two kinds of events, both emitted as all-day calendar entries:
   - Milestones: fun thresholds keyed to HUMAN-equivalent age.
   - Developmental: keyed to raw CAT age (vet-ish reminders).
   Each returns { date, summary, description }.
   ------------------------------------------------------------ */

// Witty milestones keyed to human-equivalent age.
const HUMAN_MILESTONES = [
  { h: 12, icon: "😼", title: "Tween Energy Unlocked",  blurb: "hits the gloriously awkward preteen phase. Eye-rolls incoming. 😼" },
  { h: 16, icon: "🎸", title: "Sweet Sixteen-ish",      blurb: "is officially a teenager. Please hide the car keys. 🎸" },
  { h: 18, icon: "🎓", title: "Technically An Adult",   blurb: "is legally grown (still refuses to get a job). 🎓" },
  { h: 21, icon: "🥂", title: "Legal Drinking Age",     blurb: "turns 21 in human years! 🥂 (No actual catnip martinis, please.)" },
  { h: 25, icon: "🪟", title: "Quarter-Life Crisis",    blurb: "is having a Quarter-Life Crisis. Staring out the window intensifies. 🪟" },
  { h: 30, icon: "🎈", title: "The Big 3-0",            blurb: "hits thirty and is DEFINITELY not stressed about it. 🎂" },
  { h: 40, icon: "🏎", title: "Mid-Life Meowsis",       blurb: "enters the Mid-Life Meowsis: sudden urge for a sporty new cardboard box. 🏎️" },
  { h: 50, icon: "👑", title: "Half A Century (Human)", blurb: "is distinguished, dignified, and more demanding than ever. 👑" },
  { h: 60, icon: "🌇", title: "The Golden Purrs",       blurb: "reaches the Golden Purrs. Naps are now a full-time career. 🌇" },
  { h: 70, icon: "🥇", title: "Silver Whiskers Club",   blurb: "joins the Silver Whiskers Club. Respect your elder. 🥇" },
];

// Developmental / vet-flavored reminders keyed to CAT age (years).
const CAT_DEV_MILESTONES = [
  { c: 0.33, icon: "😽", title: "Puberty Window Begins", blurb: "is hitting kitty puberty (~4 months). Spay/neuter chat time. 😽" },
  { c: 1,    icon: "🎉", title: "First Birthday!",       blurb: "is 1 cat year old — roughly a 15-year-old human. Teenager mode: ON. 🎉" },
  { c: 2,    icon: "🌀", title: "The Terrible Twos",     blurb: "enters peak zoomies. Secure your houseplants. 🌀" },
  { c: 7,    icon: "🩺", title: "Senior Wellness Check", blurb: "is a mature adult (~7). A gentle nudge for a vet wellness check. 🩺" },
  { c: 11,   icon: "😴", title: "Certified Senior Cat",  blurb: "is officially a senior. Prescription: extra cozy naps. 😴" },
  { c: 15,   icon: "👑", title: "Distinguished Elder",   blurb: "is a distinguished elder statescat. Treats are now a human right. 👑" },
];

/* Build the full event list for a cat. Emits events from now
   into the future up to `horizonYears` of real time. */
function buildEvents(cat) {
  const { name, birth, slope, breed, horizonYears = 25 } = cat;
  const events = [];
  const now = new Date();
  const horizon = new Date(now.getTime() + horizonYears * YEAR_DAYS * DAY_MS);
  const be = BREEDS[breed] || BREEDS.shorthair;

  // Human-age milestones -> convert target human age to a real date.
  for (const m of HUMAN_MILESTONES) {
    const catAge = humanToCat(m.h, slope);
    const date = addCatYears(birth, catAge);
    if (date > horizon) continue;
    events.push({
      date,
      icon: m.icon,
      summary: `Catlendar: ${name} — ${m.title} ${m.icon}`,
      description: `${name} ${m.blurb}\n\n(That's ${m.h} human-equivalent years.)`,
    });
  }

  // Developmental milestones keyed to cat age.
  for (const d of CAT_DEV_MILESTONES) {
    const date = addCatYears(birth, d.c);
    if (date > horizon) continue;
    const human = fmtHuman(catToHuman(d.c, slope));
    events.push({
      date,
      icon: d.icon,
      summary: `Catlendar: ${name} — ${d.title} ${d.icon}`,
      description: `${name} ${d.blurb}\n\n(Cat age ${d.c} yr ≈ ${human} human years.)`,
    });
  }

  // Yearly "gotcha/birthday" recurring anchor: one all-day event per
  // cat birthday announcing the new human-equivalent age.
  for (let y = 1; y <= horizonYears; y++) {
    const date = addCatYears(birth, y);
    if (date < now || date > horizon) continue;
    const human = fmtHuman(catToHuman(y, slope));
    events.push({
      date,
      icon: "🎂",
      summary: `Catlendar: ${name} turns ${y} 🎂 (${human} in human years)`,
      description: `Happy birthday, ${name}! ${y} trips around the sun ≈ ${human} human years.`,
    });
  }

  events.sort((a, b) => a.date - b.date);
  return events;
}

/* ------------------------------------------------------------
   5) iCAL / .ics GENERATOR
   Produces a spec-compliant VCALENDAR string. All-day events use
   DATE values; lines are CRLF-terminated and folded at 75 octets.
   ------------------------------------------------------------ */
function icsDate(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

function icsStamp(d) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function icsEscape(s) {
  return String(s)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

// Fold long lines to 75 octets per RFC 5545.
function fold(line) {
  const bytes = [];
  let out = "";
  let len = 0;
  for (const ch of line) {
    const chLen = new TextEncoder().encode(ch).length;
    if (len + chLen > 74) {
      bytes.push(out);
      out = " " + ch; // continuation lines start with a space
      len = 1 + chLen;
    } else {
      out += ch;
      len += chLen;
    }
  }
  bytes.push(out);
  return bytes.join("\r\n");
}

function uid(i, birth) {
  return `catlendar-${birth.getTime()}-${i}@catlendar.app`;
}

function generateICS(cat) {
  const events = buildEvents(cat);
  const stamp = icsStamp(new Date());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Catlendar//Cat Age Milestones//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEscape(cat.name)}'s Catlendar`,
    "X-WR-TIMEZONE:UTC",
  ];

  events.forEach((ev, i) => {
    const start = icsDate(ev.date);
    const end = icsDate(new Date(ev.date.getTime() + DAY_MS)); // all-day = next day
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid(i, cat.birth)}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${icsEscape(ev.summary)}`,
      `DESCRIPTION:${icsEscape(ev.description)}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "TRIGGER:-P0DT9H0M0S",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsEscape(ev.summary)}`,
      "END:VALARM",
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n");
}

/* Convenience: everything the UI needs in one call. */
function computeCat({ name, birth, breed, indoorOnly, neutered, healthyWeight, longLivedParent }) {
  const be = BREEDS[breed] || BREEDS.shorthair;
  const slope = slopeFromModifiers({
    indoorOnly, neutered, healthyWeight, longLivedParent, breedFactor: be.breedFactor,
  });
  const catAge = catAgeYearsAt(birth);
  const humanAge = catToHuman(catAge, slope);
  const cat = { name, birth, breed, slope };
  return { cat, breedInfo: be, slope, catAge, humanAge, events: buildEvents(cat) };
}

// Export for browser + tests.
if (typeof module !== "undefined") {
  module.exports = { catToHuman, humanToCat, slopeFromModifiers, BREEDS,
    buildEvents, generateICS, computeCat, catAgeYearsAt };
}
