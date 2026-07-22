# 🐱 Catlendar

How old is your cat in human years? Catlendar turns a cat's birthday into a
personalised calendar of milestones — from the Terrible Twos to the Mid-Life
Meowsis — and exports it as a standard `.ics` file.

Static site. No build step, no backend, no tracking. Everything runs in the browser.

## Files

| File | Role |
|------|------|
| `index.html` | Markup, styles, meta/OG tags |
| `catlendar.js` | Pure logic: aging curve, milestones, `.ics` generator |
| `app.js` | UI controller, log timeline, cat card, sharing |
| `og.jpg` | 1200×630 link-preview image |

## The aging model

`AGE_ANCHORS` holds the standard veterinary values (AAHA/AAFP feline life
stages, as reproduced by International Cat Care, Purina and IAMS). We
interpolate linearly between them rather than fitting a smooth curve, so every
published anchor lands exactly on the number owners and vets recognise:

| Cat age | Human-equivalent |
|---------|------------------|
| 3 months | 4 |
| 6 months | 10 |
| 1 year | 15 |
| 18 months | 21 |
| 2 years | 24 |
| 3+ years | +4 per year |

Verified against the published table all the way to 18 years = 88.

**Rates.** `agingRateAt()` returns the *instantaneous* gradient, which is only
valid for spacing a single step — the kitten bands are short, so extrapolating
it across a year over-claims badly. For any "per year" figure use
`humanYearsGainedOver()`, which integrates across band changes. A newborn gains
**15** human years in its first 12 months (not 20, the peak instantaneous rate);
an adult gains 4.

The `3+` slope is nudged by breed and the optional health toggles
(indoor-only, long-lived parent) via `slopeFromModifiers()`, clamped to 3.2–4.6
so it never produces silly numbers. `humanToCat()` is the exact inverse — that's
what lets a milestone defined in *human* years ("Legal Drinking Age = 21") land
on a real calendar date.

## The timeline

`renderLogTimeline()` plots the next 5 years on a **log-scaled x-axis** (in months):

```
x = log(1 + months) / log(1 + 60)
```

So the first ~7 months take up half the width and the tail compresses. Near-term
milestones stay readable without dropping the 5-year horizon.

## Local development

```sh
python3 -m http.server 4567
# open http://localhost:4567
```

Script tags carry a `?v=N` cache-buster — bump it when shipping JS changes.

## Regenerating og.jpg

The OG image is drawn on a canvas. To change it, edit the drawing code and
re-render at 1200×630, then export as JPEG (quality ~0.88) to keep it under 40 KB.

## Deploy

Static — any host works. Push to GitHub and import into Vercel, or drag the
folder onto Netlify.

> **After deploying:** update the absolute URLs in `index.html`
> (`og:url`, `og:image`, `twitter:image`, `canonical`) to the live domain.
> Link previews will not render until these point at a reachable https URL.
