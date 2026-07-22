/* Live calendar feed.
 *
 * Subscribed clients re-fetch this every day or so, and because the events
 * are recomputed from the birthday on each request, the feed keeps rolling
 * forward forever — that's the difference between this and a one-off .ics
 * download.
 *
 * Everything needed is in the query string; there is no database and no
 * account. The cat's name is the only personal-ish data and it never leaves
 * the URL the user chose to subscribe with.
 */
const { computeCat, generateICS } = require("../catlendar.js");

const flag = (v, dflt) => (v === undefined ? dflt : v === "1" || v === "true");

module.exports = (req, res) => {
  const q = req.query || {};

  const name = String(q.n || "Your cat").slice(0, 24).trim() || "Your cat";
  const dob = String(q.d || "");

  // Reject anything that isn't a plain YYYY-MM-DD we can trust.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    res.status(400).json({ error: "Missing or malformed 'd' (expected YYYY-MM-DD)." });
    return;
  }

  const birth = new Date(dob + "T00:00:00Z");
  if (Number.isNaN(birth.getTime())) {
    res.status(400).json({ error: "Unparseable date." });
    return;
  }

  // A birthday in the future, or older than any cat has ever lived, is a typo.
  const ageYears = (Date.now() - birth.getTime()) / (365.25 * 86400000);
  if (ageYears < 0 || ageYears > 40) {
    res.status(400).json({ error: "Date of birth out of range." });
    return;
  }

  const { cat } = computeCat({
    name,
    birth,
    breed: String(q.b || "shorthair"),
    indoorOnly: flag(q.i, true),
    neutered: flag(q.s, true),
    healthyWeight: flag(q.w, true),
    longLivedParent: flag(q.g, false),
  });

  const ics = generateICS(cat);

  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", `inline; filename="catlendar.ics"`);
  // Let calendar clients and the CDN cache for an hour; the feed only
  // changes meaningfully day to day.
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.status(200).send(ics);
};
