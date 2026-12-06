# Launch post

Draft, 2026-12-07. Not published.

**AI-drafted. Do not paste it into Hacker News, DEV, free-for-dev or
Lissy93/awesome-privacy**: their rules forbid it. For those, write your own words
from the facts below. Elsewhere, rewrite it until it sounds like you.

## The post

**Shrink your images without uploading them**

Your files never leave your browser. That is the point of Pare.

Many online image compressors send your photo to a server and send back a smaller
one. Pare does the work in the browser tab. There is no upload, no account and no
analytics.

You can check that yourself. Open Pare, shrink one image, then turn off your
Wi-Fi and shrink another the same way. It still works.

Drop in a photo and you get the same photo back, smaller, in the same format.
Images wider than 1920 px are scaled down to that unless you choose otherwise.
Each re-encoded image shows a measured similarity score, so you can see what the
smaller size cost. Camera details and location are removed.

If you build websites, it can also make AVIF and WebP versions and write the
`<picture>` tag for you.

[TODO: one or two sentences in your own words on why you built it.]

It's free, including for work: https://pare.devstash.me

It is slower in Firefox, and I'd like to know what breaks. [TODO: where should
people send feedback? devstash.me/contact?]

## Short version

> Pare makes your images smaller without uploading them. The work happens in your
> browser tab: turn off your Wi-Fi after the first image and it keeps going. Free,
> no account. https://pare.devstash.me

## One line, for directory forms

> Free image, font and code optimizer that runs in your browser. Files are never
> uploaded.

## Facts behind it

| Claim | Where it comes from |
|---|---|
| Files are not uploaded | No upload code in `src/`: the only `fetch` calls get Pare's own sample image and its encoders. The live security policy (`connect-src 'self'`) blocks connections to other sites. |
| Works offline | After one visit, for each tool you have already used once (ADR-023). |
| Similarity score | SSIM, measured on the finished file (ADR-049). An original kept as it was has no score. |
| Slower in Firefox | Measured in ADR-047. |

**If someone asks about phones:** files sent to the installed Android app from the
share sheet are caught on the device by the service worker (`public/sw.js`).

## Don't say

- "The only one": Squoosh also works in the browser.
- "Open source": the code can be read, but not reused.
- Any percentage saved, until it is measured on real photos.
  [TODO: run 5 to 10 of your own photos if you want a number in the post.]
- Anything about users, speed scores or Google ranking.
