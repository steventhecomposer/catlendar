/* ============================================================
   CATLENDAR — core engine
   Pure functions, no DOM. Everything runs in the browser.
   ============================================================ */

const DAY_MS = 86400000;
const YEAR_DAYS = 365.25;
// Human-equivalent years gained per calendar year once a cat is 2+.
const ADULT_RATE = 4;

/* ------------------------------------------------------------
   1) AGE CONVERSION — deliberately breed- and lifestyle-agnostic.

   Maturity and longevity are two different things. Every published
   cat-age chart measures DEVELOPMENT: a one-year-old cat is physically
   adult whatever its breed, so the conversion is universal. How long a
   cat is likely to LIVE varies enormously by breed (Sphynx 6.7 years vs
   Birman 14.4) — but that belongs in life stages and care timing, not
   in this number. Keeping them separate means our headline age always
   reproduces the chart an owner can check against Purina or their vet.
   ------------------------------------------------------------ */
/* Published anchor points for cat age -> human-equivalent age. These are
   the standard veterinary values (AAHA/AAFP feline life stages, as
   reproduced by International Cat Care, Purina and IAMS): 3 months = 4,
   6 months = 10, 1 year = 15, 18 months = 21, 2 years = 24, then the
   familiar "+4 per year". We interpolate linearly between the published
   points rather than inventing a smooth curve, so every anchor lands
   exactly on the number vets and owners recognise. */
const AGE_ANCHORS = [
  [0, 0],
  [0.25, 4],
  [0.5, 10],
  [1, 15],
  [1.5, 21],
  [2, 24],
];

function catToHuman(catYears) {
  if (catYears <= 0) return 0;
  for (let i = 1; i < AGE_ANCHORS.length; i++) {
    const [c0, h0] = AGE_ANCHORS[i - 1];
    const [c1, h1] = AGE_ANCHORS[i];
    if (catYears <= c1) return h0 + ((catYears - c0) * (h1 - h0)) / (c1 - c0);
  }
  return 24 + (catYears - 2) * ADULT_RATE;
}

/* Inverse: given a target HUMAN age, what CAT age reaches it?
   Used to place milestone events on real calendar dates. */
function humanToCat(humanYears) {
  if (humanYears <= 0) return 0;
  for (let i = 1; i < AGE_ANCHORS.length; i++) {
    const [c0, h0] = AGE_ANCHORS[i - 1];
    const [c1, h1] = AGE_ANCHORS[i];
    if (humanYears <= h1) return c0 + ((humanYears - h0) * (c1 - c0)) / (h1 - h0);
  }
  return 2 + (humanYears - 24) / ADULT_RATE;
}

/* ------------------------------------------------------------
   2) BREEDS
   `lifeExp` is measured life expectancy from birth, from the 2024
   VetCompass UK life-table study (Teng et al., J Feline Med Surg,
   ~8,000 cats). These drive life-stage and senior-care timing only —
   never the age conversion above.
   ------------------------------------------------------------ */
/* `base: "moggie"` marks a coat colour or pattern rather than a breed: it
   takes the crossbred lifespan. */
const BREEDS = {
  moggie:    { label: "Moggie / Crossbreed", emoji: "🐱",   lifeExp: 11.9 },
  tuxedo:    { label: "Tuxedo",              emoji: "🎩",   lifeExp: 11.9, base: "moggie" },
  tabby:     { label: "Tabby",               emoji: "🐯",   lifeExp: 11.9, base: "moggie" },
  ginger:    { label: "Ginger",              emoji: "🧡",   lifeExp: 11.9, base: "moggie" },
  black:     { label: "Black Cat",           emoji: "🐈‍⬛", lifeExp: 11.9, base: "moggie" },
  calico:    { label: "Calico / Tortie",     emoji: "🎨",   lifeExp: 11.9, base: "moggie" },
  british:   { label: "British Shorthair",   emoji: "🧸",   lifeExp: 9.6 },
  mainecoon: { label: "Maine Coon",          emoji: "🦁",   lifeExp: 9.7 },
  norwegian: { label: "Norwegian Forest",    emoji: "🌲",   lifeExp: 10.0 },
  russian:   { label: "Russian Blue",        emoji: "💙",   lifeExp: 9.7 },
  bengal:    { label: "Bengal",              emoji: "🐆",   lifeExp: 8.5 },
  persian:   { label: "Fluffy Persian",      emoji: "😺",   lifeExp: 10.9 },
  siamese:   { label: "Sleek Siamese",       emoji: "🐈",   lifeExp: 11.7 },
  burmese:   { label: "Burmese / Birman",    emoji: "🐈‍⬛", lifeExp: 14.4 },
  ragdoll:   { label: "Ragdoll",             emoji: "😻",   lifeExp: 10.3 },
  sphynx:    { label: "Sphynx",              emoji: "🐾",   lifeExp: 6.7 },
};

/* Lifestyle effects, in YEARS of life expectancy, straight from the same
   study — no longer laundered through an aging slope. */
function lifeExpectancy({
  breed = "moggie",
  indoorOnly = true,
  neutered = true,
  healthyWeight = true,
  longLivedParent = false,
} = {}) {
  const base = (BREEDS[breed] || BREEDS.moggie).lifeExp;
  let years = base;
  if (neutered) years += 1.07;        // entire cats: 4.29x odds of death before 3
  else years -= 1.07;
  if (indoorOnly) years += 0.9;       // fewer trauma and infection deaths
  else years -= 0.9;
  if (healthyWeight) years += 0.5;    // lifespan falls either side of ideal
  if (longLivedParent) years += 0.6;  // heritable longevity
  return Math.max(5, years);
}

/* ------------------------------------------------------------
   2b) LIFE STAGES (International Cat Care / AAFP naming)
   ------------------------------------------------------------ */
const LIFE_STAGES = [
  { key: "kitten",  label: "Kitten",       emoji: "🍼", from: 0,  to: 0.5, blurb: "Growing at a ridiculous rate." },
  { key: "junior",  label: "Junior",       emoji: "🌱", from: 0.5, to: 2,  blurb: "Full of beans and still filling out." },
  { key: "prime",   label: "Prime",        emoji: "💅", from: 2,  to: 7,   blurb: "Peak cat. Absolutely thriving." },
  { key: "mature",  label: "Mature Adult", emoji: "🛋", from: 7,  to: 11,  blurb: "The comfortable years. Naps are serious now." },
  { key: "senior",  label: "Senior",       emoji: "👑", from: 11, to: 15,  blurb: "Distinguished, opinionated, and owed treats." },
  { key: "super",   label: "Super Senior", emoji: "🏆", from: 15, to: 99,  blurb: "A living legend. Genuinely remarkable." },
];

function lifeStageFor(catYears) {
  return LIFE_STAGES.find((s) => catYears < s.to) || LIFE_STAGES[LIFE_STAGES.length - 1];
}

function nextLifeStage(catYears) {
  const i = LIFE_STAGES.findIndex((s) => catYears < s.to);
  return i >= 0 && i < LIFE_STAGES.length - 1 ? LIFE_STAGES[i + 1] : null;
}

/* ------------------------------------------------------------
   2c) FAMOUS CATS
   Real cats only — every one of these is documented. `breed` and
   `stage` are matching hints; `age` is the age they actually reached
   where it's recorded.
   ------------------------------------------------------------ */
const OLDEST_CAT_YEARS = 38; // Creme Puff, the Guinness record

const FAMOUS_CATS = [
  { name: "Creme Puff", emoji: "🏆", age: 38, stage: "super",
    fact: "lived to 38 — the oldest cat ever recorded, in Austin, Texas." },
  { name: "Scooter", emoji: "🐈", breed: "siamese", age: 30, stage: "super",
    fact: "was a Siamese who reached 30, and was named world's oldest living cat in 2016." },
  { name: "Towser", emoji: "🥃", age: 24, stage: "senior",
    fact: "worked a Scottish distillery for 24 years and is credited with catching almost 29,000 mice." },
  { name: "Choupette", emoji: "💎", breed: "burmese", stage: "prime",
    fact: "belonged to Karl Lagerfeld, has her own maids, and is one of the most photographed cats alive." },
  { name: "Ted Nude-Gent", emoji: "🎬", breed: "sphynx", stage: "prime",
    fact: "was the Sphynx who played Mr. Bigglesworth in the Austin Powers films." },
  { name: "Palmerston", emoji: "🎩", breed: "tuxedo", stage: "prime",
    fact: "was the tuxedo Chief Mouser at the UK Foreign Office from 2016 to 2020." },
  { name: "Larry", emoji: "🏛", breed: "moggie", stage: "mature",
    fact: "has been Chief Mouser to the UK Cabinet Office at 10 Downing Street since 2011." },
  { name: "Tama", emoji: "🚉", stage: "mature",
    fact: "was made station master of a Japanese railway station, and is credited with saving the line." },
  { name: "Félicette", emoji: "🚀", stage: "junior",
    fact: "is the only cat ever to have gone to space, launched by France in 1963." },
  { name: "Unsinkable Sam", emoji: "⚓", stage: "prime",
    fact: "survived three separate ship sinkings during the Second World War." },
  { name: "Stubbs", emoji: "🎩", age: 20, stage: "senior",
    fact: "served as honorary mayor of Talkeetna, Alaska for two decades." },
  { name: "Trim", emoji: "🧭", stage: "prime",
    fact: "sailed with Matthew Flinders and was the first cat to circumnavigate Australia." },
  { name: "Mrs Chippy", emoji: "🧊", breed: "moggie", stage: "junior",
    fact: "joined Shackleton's Endurance expedition to Antarctica in 1914." },
];

/* Pick a stable match: prefer a shared breed, then a shared life stage,
   then anything. Deterministic per cat so it never flickers on reload. */
function matchFamousCat(breed, catYears, seed = "") {
  const stage = lifeStageFor(catYears).key;

  /* A famous cat of a DIFFERENT breed is disqualified outright — telling a
     Siamese owner their twin is a Sphynx is just wrong. "Moggie" is a
     catch-all rather than a real breed, so a moggie match is only a weak
     signal and life stage is usually the more interesting hook. */
  const scoreOf = (f) => {
    let s = 0;
    if (f.breed) {
      // Coat patterns are crossbreeds too, so moggie twins stay open to them.
      const base = (BREEDS[breed] || BREEDS.moggie).base;
      if (f.breed === breed) s += breed === "moggie" ? 1 : 3;
      else if (f.breed === "moggie" && base === "moggie") s += 1;
      else return null;
    }
    if (f.stage === stage) s += 2;
    return s;
  };

  const scored = FAMOUS_CATS.map((f) => [f, scoreOf(f)]).filter(([, s]) => s !== null);
  const best = Math.max(...scored.map(([, s]) => s));
  const pool = scored.filter(([, s]) => s === best).map(([f]) => f);

  // Deterministic within a pool, so it never flickers between reloads.
  let h = 0;
  for (const ch of String(seed) + stage) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}

/* ------------------------------------------------------------
   2c-ii) CAT ZODIAC
   The Western sun sign, keyed off the birthday we already collect —
   with a feline personality for each. `symbol` is the astrological glyph
   for use in text ("Scorpio ♏"); `emoji` is a pictorial icon that reads
   better on a card than the tiny glyph does.
   ------------------------------------------------------------ */
const ZODIAC = {
  aries:       { name: "Aries",       symbol: "♈", emoji: "🐏", dates: "Mar 21 – Apr 19",
    blurb: "First to the food bowl, first through the door, first to knock the glass off the table. All courage, zero impulse control." },
  taurus:      { name: "Taurus",      symbol: "♉", emoji: "🐂", dates: "Apr 20 – May 20",
    blurb: "Has one favourite blanket and will fight you for it. Runs entirely on snacks and warmth. Frankly, aspirational." },
  gemini:      { name: "Gemini",      symbol: "♊", emoji: "🎭", dates: "May 21 – Jun 20",
    blurb: "Two moods — 'pet me forever' and 'how dare you touch me' — switched with no warning. You will never be bored." },
  cancer:      { name: "Cancer",      symbol: "♋", emoji: "🌙", dates: "Jun 21 – Jul 22",
    blurb: "A soft, sensitive homebody who knows the moment you're sad and sits on your keyboard about it." },
  leo:         { name: "Leo",         symbol: "♌", emoji: "👑", dates: "Jul 23 – Aug 22",
    blurb: "Believes the sunniest spot, the highest shelf and your full attention are theirs by birthright. Usually correct." },
  virgo:       { name: "Virgo",       symbol: "♍", emoji: "🧼", dates: "Aug 23 – Sep 22",
    blurb: "Grooms for six hours a day and judges you for not doing the same. A perfectionist in a fur coat." },
  libra:       { name: "Libra",       symbol: "♎", emoji: "⚖️", dates: "Sep 23 – Oct 22",
    blurb: "Wants everyone to get along and the food bowl kept exactly half-full. Charming, indecisive, deeply photogenic." },
  scorpio:     { name: "Scorpio",     symbol: "♏", emoji: "🦂", dates: "Oct 23 – Nov 21",
    blurb: "Intense, secretive, and still holding a grudge about that one vet visit. Loves you fiercely, bites you for it." },
  sagittarius: { name: "Sagittarius", symbol: "♐", emoji: "🏹", dates: "Nov 22 – Dec 21",
    blurb: "Escape artist and windowsill philosopher. Would bolt out the door for an adventure, then miss you terribly." },
  capricorn:   { name: "Capricorn",   symbol: "♑", emoji: "🐐", dates: "Dec 22 – Jan 19",
    blurb: "Dignified, disciplined, asleep by 9pm. Has a routine, and heaven help you if dinner runs late." },
  aquarius:    { name: "Aquarius",    symbol: "♒", emoji: "🏺", dates: "Jan 20 – Feb 18",
    blurb: "The weird one, proudly. Drinks only from the tap, sits in boxes two sizes too small, befriends the dog out of spite." },
  pisces:      { name: "Pisces",      symbol: "♓", emoji: "🐟", dates: "Feb 19 – Mar 20",
    blurb: "A dreamy little soul who stares at nothing, naps in the sink, and feels absolutely everything. An artist." },
};

/* Sun sign from a birth date. Cutoffs are the inclusive LAST day of each
   sign (a common Western tropical set); the wrap from late Dec back into
   Jan both resolve to Capricorn. */
const ZODIAC_CUTOFFS = [
  [119, "capricorn"], [218, "aquarius"], [320, "pisces"], [419, "aries"],
  [520, "taurus"], [620, "gemini"], [722, "cancer"], [822, "leo"],
  [922, "virgo"], [1022, "libra"], [1121, "scorpio"], [1221, "sagittarius"],
  [1231, "capricorn"],
];

function zodiacFor(birth) {
  const v = (birth.getMonth() + 1) * 100 + birth.getDate();
  for (const [cut, key] of ZODIAC_CUTOFFS) {
    if (v <= cut) return { key, ...ZODIAC[key] };
  }
  return { key: "capricorn", ...ZODIAC.capricorn };
}

/* ------------------------------------------------------------
   2d) FUN FACTS — shown while the calendar is being built.
   ------------------------------------------------------------ */
const CAT_FACTS = [
  "A group of cats is called a clowder. 🐾",
  "Cats sleep around 15 hours a day — roughly two thirds of their life.",
  "A cat's nose print is unique, like a human fingerprint. 👃",
  "Cats can rotate their ears 180 degrees using 32 separate muscles.",
  "Domestic cats can sprint at roughly 30 mph — faster than Usain Bolt. 🏃",
  "Cats only meow at humans. Adults barely meow at each other at all. 🗣",
  "A cat's purr sits in a frequency range associated with healing. 💛",
  "Cats have a third eyelid, called the haw.",
  "Whiskers are roughly as wide as the cat — a built-in gap measurer. 📏",
  "Cats walk like camels and giraffes: both right legs, then both left. 🐫",
  "A cat's heart beats nearly twice as fast as a human's. ❤️",
  "Cats can't taste sweetness — they lack the receptor entirely. 🍬",
  "The oldest known pet cat was found in a 9,500-year-old grave in Cyprus.",
  "Cats have 244 bones — about 24 more than we do. 🦴",
];

const BREED_FACTS = {
  moggie: "Crossbred cats outlive purebreds by well over a year on average. 🧬",
  persian: "Persians are one of the oldest recognised breeds, known in Europe since the 1600s.",
  siamese: "Siamese kittens are born pure white — their points darken in the cooler parts of the body. 🌡",
  burmese: "Burmese and Birmans top the life-expectancy tables at around 14.4 years. 🏅",
  ragdoll: "Ragdolls are named for going completely floppy when you pick them up. 🎀",
  sphynx: "Sphynx cats aren't truly hairless — they're covered in a fine, suede-like down. ✨",
  tuxedo: "Tuxedo is a coat pattern, not a breed — a black cat in a white shirt front. 🎩",
  tabby: "Many tabbies wear an 'M' shaped marking on their forehead. 🐯",
  ginger: "Most ginger cats are male — roughly four in every five. 🧡",
  black: "In Britain and Japan, black cats are traditionally seen as lucky. 🍀",
  calico: "Calico and tortoiseshell cats are almost always female: the colour genes sit on the X chromosome. 🧬",
  british: "The British Shorthair is often said to have inspired the Cheshire Cat. 😸",
  mainecoon: "Maine Coons are one of the largest domestic breeds, with shaggy coats and tufted ears. 🦁",
  norwegian: "Norwegian Forest Cats wear a thick double coat built for Scandinavian winters. ❄️",
  russian: "A Russian Blue's silver-tipped double coat makes it seem to shimmer. ✨",
  bengal: "Bengals descend from crosses between domestic cats and the Asian leopard cat. 🐆",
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

function ordinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/* How fast the cat is gaining human-equivalent years right now — the
   gradient of whichever anchor segment they're currently in. This is an
   INSTANTANEOUS rate: the kitten bands are short, so never extrapolate it
   across a whole year. Use humanYearsGainedOver() for "per year" claims. */
function agingRateAt(catYears) {
  for (let i = 1; i < AGE_ANCHORS.length; i++) {
    const [c0, h0] = AGE_ANCHORS[i - 1];
    const [c1, h1] = AGE_ANCHORS[i];
    if (catYears <= c1) return (h1 - h0) / (c1 - c0);
  }
  return ADULT_RATE;
}

/* Human-equivalent years actually gained over the next `years` of real
   time. Integrates across band changes, so it stays honest for kittens. */
function humanYearsGainedOver(catYears, years = 1) {
  return catToHuman(catYears + years) - catToHuman(catYears);
}

function paceNote(name, date, birth) {
  const catAge = catAgeYearsAt(birth, date);
  // Spacing to the NEXT tick uses the instantaneous rate, which is correct
  // for a single step even inside a short kitten band.
  const rate = agingRateAt(catAge);
  const days = YEAR_DAYS / rate;
  let every;
  if (days < 21) every = `about every ${Math.round(days)} days`;
  else if (days < 60) every = `about every ${Math.round(days / 7)} weeks`;
  else every = `about every ${Math.round(days / 30.44)} months`;
  return `Right now ${name} gains a human year ${every}. 🐾`;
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
  const { name, birth, breed, horizonYears = 25 } = cat;
  const events = [];
  const now = new Date();
  const horizon = new Date(now.getTime() + horizonYears * YEAR_DAYS * DAY_MS);
  const be = BREEDS[breed] || BREEDS.shorthair;

  // Human-age milestones -> convert target human age to a real date.
  for (const m of HUMAN_MILESTONES) {
    const catAge = humanToCat(m.h);
    const date = addCatYears(birth, catAge);
    // Forward-looking only — nobody wants years of past events dropped
    // into their calendar when they subscribe.
    if (date < now || date > horizon) continue;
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
    if (date < now || date > horizon) continue;
    const human = fmtHuman(catToHuman(d.c));
    events.push({
      date,
      icon: d.icon,
      summary: `Catlendar: ${name} — ${d.title} ${d.icon}`,
      description: `${name} ${d.blurb}\n\n(Cat age ${d.c} yr ≈ ${human} human years.)`,
    });
  }

  // The real birthday — one per trip around the sun.
  for (let y = 1; y <= horizonYears; y++) {
    const date = addCatYears(birth, y);
    if (date < now || date > horizon) continue;
    const human = fmtHuman(catToHuman(y));
    events.push({
      date,
      icon: "🎉",
      summary: `Catlendar: ${name}'s ${ordinal(y)} Birthday! 🎉`,
      description: `Happy birthday, ${name}! ${y} trip${y === 1 ? "" : "s"} around the sun ≈ ${human} human years.`,
    });
  }

  /* Every human-equivalent year, not just every calendar year. Cats gain
     roughly four human years per year as adults (and one every couple of
     weeks as kittens), so these land far more often than a birthday —
     which is the whole point of subscribing. Milestone ages are skipped
     here because they already have their own, better-titled event. */
  const milestoneAges = new Set(HUMAN_MILESTONES.map((m) => m.h));
  const humanNow = catToHuman(catAgeYearsAt(birth, now));
  const humanAtHorizon = catToHuman(catAgeYearsAt(birth, horizon));

  for (let h = Math.max(1, Math.ceil(humanNow)); h <= Math.floor(humanAtHorizon); h++) {
    if (milestoneAges.has(h)) continue;
    const date = addCatYears(birth, humanToCat(h));
    if (date < now || date > horizon) continue;
    events.push({
      date,
      icon: "🎂",
      summary: `Catlendar: ${name} is now ${h} in human years 🎂`,
      description:
        `${name} reaches ${h} human-equivalent years today.\n\n` +
        `${paceNote(name, date, birth)}`,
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
    // Tell subscribing clients how often to re-fetch the feed.
    "REFRESH-INTERVAL;VALUE=DURATION:P1D",
    "X-PUBLISHED-TTL:P1D",
    `X-WR-CALDESC:${icsEscape(`Every human-equivalent year of ${cat.name}'s life, plus milestones.`)}`,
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

/* Convenience: everything the UI needs in one call.
   Note humanAge comes straight from the published chart — breed and
   lifestyle deliberately do not touch it. They shape lifeExp instead. */
function computeCat({ name, birth, breed, indoorOnly, neutered, healthyWeight, longLivedParent }) {
  const be = BREEDS[breed] || BREEDS.moggie;
  const catAge = catAgeYearsAt(birth);
  const humanAge = catToHuman(catAge);
  const cat = { name, birth, breed };
  return {
    cat,
    breedInfo: be,
    catAge,
    humanAge,
    lifeExp: lifeExpectancy({ breed, indoorOnly, neutered, healthyWeight, longLivedParent }),
    stage: lifeStageFor(catAge),
    nextStage: nextLifeStage(catAge),
    famous: matchFamousCat(breed, catAge, name),
    zodiac: zodiacFor(birth),
    events: buildEvents(cat),
  };
}

// Export for browser + tests.
if (typeof module !== "undefined") {
  module.exports = { catToHuman, humanToCat, BREEDS, LIFE_STAGES, FAMOUS_CATS,
    CAT_FACTS, BREED_FACTS, OLDEST_CAT_YEARS, ZODIAC, lifeExpectancy, lifeStageFor,
    nextLifeStage, matchFamousCat, zodiacFor, buildEvents, generateICS, computeCat,
    catAgeYearsAt, agingRateAt, ordinal, humanYearsGainedOver, AGE_ANCHORS };
}
