# Catlendar — road to 1,000 followers

Two dates, one campaign:

| Milestone | Date | Goal |
|---|---|---|
| **International Cat Day** (UK/global) | **Sat 8 Aug 2026** | Launch spike, ~150–300 followers, learn what lands |
| **National Cat Day** (US) | **Thu 29 Oct 2026** | **1,000 followers** |

Aug 8 is the rehearsal, Oct 29 is the target. The 11 weeks between are for
doubling down on whatever format wins.

---

## The assets

`social/` holds **70 ready-to-post images** (35 posts × 2 sizes) plus
`captions.csv`, all generated from the live site data by `tools/studio.html`.

- `*--story.png` — 1080×1920, for TikTok / Reels / Stories
- `*--feed.png` — 1080×1080, for Instagram feed / Facebook

Regenerate any time the site copy changes:

```sh
node tools/export-server.js          # terminal 1
python3 -m http.server 4567          # terminal 2
open http://localhost:4567/tools/studio.html
# hit "Export everything" and "Export captions.csv"
```

Because the studio imports `catlendar.js`, the social content can never
contradict what the site says — fix a fact once and re-export.

### What's in the set

| Pillar | Count | Why it works |
|---|---|---|
| Cats in history | 12 | Real, documented stories that stand alone without the product |
| Did you know | 14 | Cheap, saveable, endlessly repeatable |
| Breed facts | 6 | Ties a specific audience to a specific post |
| Cat maths hooks | 2 | Counterintuitive, and leads straight into the product |
| Lifespan data | 1 | The most surprising thing we know |

---

## Launch plan — 17 days to Aug 8

Two posts a day: one story format, one feed. Save the strongest hooks for
the day itself.

| Days | Focus |
|---|---|
| **T-17 → T-10** | Cats in history. Build a posting habit and a baseline. No hard selling — these earn follows on their own. |
| **T-9 → T-3** | Alternate facts and breed posts. Start replying to every comment; early engagement is what teaches the algorithm who to show you to. |
| **T-2 → T-1** | Tease Cat Day. "Something for your cat's calendar on Saturday." |
| **Aug 8** | Lead with `hook-birthdays`, then `data-lifespan`, then a Reel of you using the site on your own cat. Post to the Facebook Page and any groups that gave permission. |
| **Aug 9–10** | Repost every user card you get. UGC is the cheapest content there is. |

### The single best post

> **"Your cat has 4 birthdays a year. You're missing three of them."**

Counterintuitive, provable, and the resolution *is* the product. If one thing
gets pinned to the profile, make it this.

---

## Account setup

Handle to grab across TikTok, Instagram and Facebook: **@catlendar**
(fallbacks: `@catlendar.app`, `@getcatlendar`)

**Bio:**
```
🐱 How old is your cat, really?
Free milestone calendar — every cat birthday, in yours
👇 catlendar.com
```

**Link in bio:** just `catlendar.com`. No link aggregator — every extra tap
loses people, and we only have one destination.

### Scheduling
Buffer, Later and Metricool all have free tiers that post automatically once
connected. Bulk-upload from `social/`, paste captions from `captions.csv`,
queue two a day. **You'll need to create the accounts and connect them** —
that part can't be automated for you.

---

## Rules

**Never** buy followers, auto-follow/unfollow, auto-DM, or join engagement
pods. All of it violates platform terms, and a shadowban a week before your
launch date is unrecoverable. 1,000 real followers beat 10,000 bought ones,
which convert to approximately zero visits.

Post consistently, reply to every comment for the first month, and let the
content do it.

---

## What to actually measure

Followers are the stated goal, but they're a weak proxy. The number that
matters is **calendar subscriptions**, tracked in Vercel Analytics
(`started` → `completed` → `subscribed`).

A single video can drive 100k views and thousands of visits on a
300-follower account. If views are high but site visits are low, the caption
or the on-screen call to action is wrong — not the content.

Weekly, check: which post drove the most `completed` events? Make four more
like it.
