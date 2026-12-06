# Three tool pages to strengthen first

Draft, 2026-12-07. A proposal only: the site has not been changed.

**The picks:** Convert to WebP, Convert to AVIF, Compress an image to a size.

## How far to trust this

- 18 impressions in 3 months is too few to show what people want. It only shows
  that Google has started showing these pages. [TODO: paste the queries,
  countries and average positions from Search Console. They could change the order.]
- I looked at one search per topic to see who else is there. I have no search
  volumes, and those were not Google's own rankings.
- Better pages will not replace links. They give people something worth linking to.

## What is wrong with all six

Each English page has about 190 words of HTML text, and nearly all of it is the
same on every page. Between the WebP and AVIF pages, only the heading, two
sentences and one menu link differ. All six share the same four questions, and
none is about the page's own task.

## 1. Convert to WebP: `/tools/convert-to-webp/`

**Why:** its Portuguese version is among Pare's best pages in Google, so there is
already a foothold. The Portuguese search showed mostly big converter sites
(FreeConvert, Kapwing, Pixlr), so the plain phrase will be hard. "Sem enviar
arquivos" (without sending files) is the angle to take.

**Add:**
- Its own questions: does transparency survive, what happens to animated GIFs,
  when is WebP the wrong choice?
- One real before-and-after, with both sizes and the similarity score.
  [TODO: a photo of yours that we may publish]
- The `<picture>` tag to paste, with a JPG fallback.
- Write the Portuguese first, not as a translation. [TODO: a Portuguese speaker to check it]

## 2. Convert to AVIF: `/tools/convert-to-avif/`

**Why:** it already gets impressions, and the search showed several small
independent tools beside the big names, so it looks the most winnable. People
looking for AVIF often run websites, and they are the ones who can link to Pare.

**Add:**
- AVIF or WebP: a short, honest comparison using the same photo in both.
- Its own questions: which browsers open it, why encoding is slow (slower still in
  Firefox), what to give older browsers?
- The `<picture>` tag with AVIF, WebP and JPG.
- **Fix:** "The smallest image format every current browser reads" is too strong.
  AVIF is often smallest, not always, and Law 5 asks for honest claims.

## 3. Compress an image to a size: `/tools/compress-image/`

**Why:** this is where "never uploaded" matters most, because people shrink ID
photos and signatures for exam, job and passport forms. Pare can also meet exact
pixels and a KB limit together, such as 200×230 under 50 KB (ADR-043), and the
page's text never says so. A Hindi version already exists.

**Risk:** it is not one of the pages you listed as getting impressions, and
"compress to 100 KB" is crowded, with other no-upload tools among the results. Aim
at the form-photo and signature need instead.

**Add:**
- The four presets in plain words: form photo, signature, passport photo, profile picture.
- Its own questions: what if it can't reach the limit, will it be cropped, why did my PNG become a JPG?
- A note that every form differs, so check its own rules.
  [TODO: which forms do you know well enough to name?]

## Why not Resize an image

It does get impressions, so this was close. But the search was full of dedicated
bulk resizers, several of which also say they don't upload. Pare's unusual part,
exact pixels plus a size limit, lives on the Compress page. Link the two pages, and
swap Resize in for Compress if the Search Console queries show a specific need.

## Before building

- Each change needs all five languages, and the text adds to the first download
  (150 KB limit), so check the size budget.
- Suggested start: WebP in English and Portuguese, then compare Search Console
  after [TODO: 6 to 8 weeks?].
