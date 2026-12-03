/* ============================================================
   CATLENDAR — drawn cat portraits, one per breed or coat.
   Emoji can't show a tuxedo (or most breeds), so each cat is a small
   SVG built from the traits below.
   ============================================================ */

const CAT_LOOKS = {
  moggie:    { coat: "#a58f7a", eye: "#a8c95a", muzzle: "#f1e9df", stripes: "#74604f" },
  tuxedo:    { coat: "#1d1d22", eye: "#c3d94e", muzzle: "#fbfaf6", blaze: true, tie: "#a78bfa" },
  tabby:     { coat: "#8d7f6c", eye: "#b9cc55", muzzle: "#e8dfd0", stripes: "#453a2e" },
  ginger:    { coat: "#e8933f", eye: "#d9b23c", muzzle: "#fbe6c8", stripes: "#b8601c" },
  black:     { coat: "#1d1d22", eye: "#f2c531" },
  calico:    { coat: "#f7f3ec", eye: "#9fc25a", patches: ["#e08a35", "#2a2628"] },
  british:   { coat: "#8f9bab", eye: "#e8952f", chubby: true },
  mainecoon: { coat: "#8a6a4b", eye: "#c9b445", muzzle: "#ead9c2", stripes: "#4c3624", fluff: true, tufts: true },
  norwegian: { coat: "#9a9690", eye: "#a9c45c", muzzle: "#fbfaf6", bib: "#fbfaf6", stripes: "#55504a", fluff: true, tufts: true },
  russian:   { coat: "#7f8c9e", eye: "#4fc983", bigEars: true },
  bengal:    { coat: "#d9a35b", eye: "#9ec04a", muzzle: "#f6e5c6", spots: "#5b3a1e" },
  persian:   { coat: "#ecd9bd", eye: "#e0a63a", fluff: true, flat: true, smallEars: true },
  siamese:   { coat: "#efe2cc", eye: "#4aa8ee", points: "#4f3a30", bigEars: true },
  burmese:   { coat: "#6b4a38", eye: "#eab42f" },
  ragdoll:   { coat: "#f3ece0", eye: "#4aa8ee", points: "#8b7a70", blaze: true, fluff: true },
  sphynx:    { coat: "#dcab98", eye: "#8fc7a2", bigEars: true, bare: true },
};

let catArtCount = 0;

function catSVG(key) {
  const c = CAT_LOOKS[key] || CAT_LOOKS.moggie;
  const id = `cat-${key}-${++catArtCount}`;
  const rim = 'stroke="#f2f2f0" stroke-opacity=".28" stroke-width="1.2" stroke-linejoin="round"';
  const rx = c.chubby ? 37 : 34;
  const ear = c.points || c.coat;

  const tip = c.bigEars ? 2 : c.smallEars ? 20 : 10;
  const ears = [1, -1].map((side) => {
    const x = (v) => (side === 1 ? v : 100 - v);
    const out = c.bigEars ? 10 : 17;
    return `<path d="M${x(out)} 46 L${x(out + 3)} ${tip} L${x(45)} 25 Z" fill="${ear}" ${rim}/>
      <path d="M${x(out + 5)} 36 L${x(out + 6)} ${tip + 8} L${x(36)} 26 Z" fill="#e59a9f" opacity=".75"/>
      ${c.tufts ? `<path d="M${x(out + 3)} ${tip + 2} L${x(out - 1)} ${tip - 8}" stroke="${ear}" stroke-width="2.5" stroke-linecap="round"/>` : ""}`;
  }).join("");

  const head = c.fluff
    ? `M50 20 C74 20 86 36 85 52 L94 62 L83 63 L88 74 L74 73 C68 82 60 84 50 84 C40 84 32 82 26 73 L12 74 L17 63 L6 62 L15 52 C14 36 26 20 50 20 Z`
    : `M50 21 C72 21 ${50 + rx} 36 ${50 + rx} 54 C${50 + rx} 72 70 83 50 83 C30 83 ${50 - rx} 72 ${50 - rx} 54 C${50 - rx} 36 28 21 50 21 Z`;

  let marks = "";
  if (c.patches) {
    marks += `<path d="M8 20 H48 C46 36 38 52 8 56 Z" fill="${c.patches[0]}"/>
      <path d="M58 20 H92 V50 C74 52 60 40 58 20 Z" fill="${c.patches[1]}"/>
      <circle cx="80" cy="68" r="10" fill="${c.patches[0]}"/>`;
  }
  if (c.points) marks += `<ellipse cx="50" cy="60" rx="23" ry="21" fill="${c.points}"/>`;
  if (c.stripes) {
    marks += `<g stroke="${c.stripes}" stroke-width="3.2" stroke-linecap="round" fill="none">
      <path d="M50 23 V36"/><path d="M41 24 L43 35"/><path d="M59 24 L57 35"/>
      <path d="M14 53 L27 56"/><path d="M16 63 L28 62"/><path d="M86 53 L73 56"/><path d="M84 63 L72 62"/></g>`;
  }
  if (c.spots) {
    marks += `<g fill="${c.spots}">${[[40, 28, 2.6], [50, 33, 2], [60, 28, 2.6], [22, 52, 3], [27, 63, 2.4], [19, 63, 2], [78, 52, 3], [73, 63, 2.4], [81, 63, 2]]
      .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.3}" ry="${r}"/>`).join("")}</g>`;
  }
  if (c.blaze) marks += `<path d="M50 30 C53 46 58 54 68 62 C76 72 66 86 50 86 C34 86 24 72 32 62 C42 54 47 46 50 30 Z" fill="#fbfaf6"/>`;
  else if (c.muzzle) marks += `<ellipse cx="50" cy="71" rx="17" ry="11" fill="${c.muzzle}"/>`;
  if (c.bare) {
    marks += `<g stroke="#a8756a" stroke-width="1.3" stroke-linecap="round" fill="none">
      <path d="M39 30 Q50 26 61 30"/><path d="M41 36 Q50 32 59 36"/><path d="M20 62 Q25 64 29 62"/><path d="M80 62 Q75 64 71 62"/></g>`;
  }

  const noseY = c.flat ? 62 : 65;
  const eyes = [36, 64].map((x) => `<ellipse cx="${x}" cy="52" rx="7" ry="7.5" fill="${c.eye}" stroke="#101010" stroke-width="1"/>
    <ellipse cx="${x}" cy="52" rx="2.4" ry="6" fill="#101010"/><circle cx="${x + 2.2}" cy="49" r="1.8" fill="#fff"/>`).join("");

  const whiskers = c.bare ? "" : `<g stroke="#d8d8d4" stroke-width=".9" stroke-linecap="round" opacity=".85" fill="none">
    <path d="M35 69 L8 66"/><path d="M35 73 L11 77"/><path d="M65 69 L92 66"/><path d="M65 73 L89 77"/></g>`;

  const chest = `<path d="M20 100 C22 84 34 76 50 76 C66 76 78 84 80 100 Z" fill="${c.coat}" ${rim}/>
    ${c.blaze || c.bib ? `<path d="M37 100 C38 86 43 78 50 78 C57 78 62 86 63 100 Z" fill="${c.bib || "#fbfaf6"}"/>` : ""}`;
  const tie = c.tie ? `<path d="M50 88 L38 82 V95 Z M50 88 L62 82 V95 Z" fill="${c.tie}"/><circle cx="50" cy="88" r="3.4" fill="${c.tie}"/>` : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -8 100 108" width="200" height="216" aria-hidden="true">
    ${chest}${ears}
    <clipPath id="${id}"><path d="${head}"/></clipPath>
    <path d="${head}" fill="${c.coat}" ${rim}/>
    <g clip-path="url(#${id})">${marks}</g>
    ${eyes}
    <path d="M46 ${noseY} H54 L50 ${noseY + 4.5} Z" fill="#e8858e"/>
    <path d="M50 ${noseY + 4} V${noseY + 7} M50 ${noseY + 7} Q46 ${noseY + 11} 43 ${noseY + 7.5} M50 ${noseY + 7} Q54 ${noseY + 11} 57 ${noseY + 7.5}"
      stroke="${c.points ? "#e9d9d2" : c.coat === "#1d1d22" && !c.blaze ? "#8a8a86" : "#3a2f2c"}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    ${whiskers}${tie}
  </svg>`;
}

/* The share card is a canvas, which needs the portraits as images. They are
   decoded up front so drawing the card stays synchronous. */
const CAT_IMAGES = {};
if (typeof Image !== "undefined") {
  for (const key of Object.keys(CAT_LOOKS)) {
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(catSVG(key));
    CAT_IMAGES[key] = img;
  }
}
