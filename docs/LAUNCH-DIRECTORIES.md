# Where Pare could be listed

Draft, 2026-12-07. Nothing has been submitted. Rules were read on each site's own
page on that date unless the row says otherwise; re-read them before submitting.

## Read this first

1. **The licence closes some doors.** Pare's source is public but all rights
   reserved, so it is not open source. Lists that require open source are under
   "Not now". [TODO: is the licence staying as it is? An open-source licence would
   open NoSignups and, later, the privacy lists.]
2. **"No upload" is not rare any more.** Squoosh and several newer tools also work
   in the browser. Never write "the only one".
3. **Some places ban AI-written text.** This is marked in the tables. Write those
   entries yourself, from the facts in LAUNCH-POST.md.
4. **Not every listing passes link value.** Where a site says nofollow, the table
   says so. Such a listing can still bring visitors.
5. **Two fixes on GitHub first**, because reviewers open the repo: the README still
   says "not deployed yet", and the repo's website field is empty.
   [TODO: OK to fix both?]

## Submit first

| Place | Rules | What to do |
|---|---|---|
| [AlternativeTo](https://alternativeto.net/faq) | Account needed. "Suggest new application" in the user menu: platforms, licence, description, tags. Reviewed before it appears. One entry per app, not one per version. No disguised advertising, no vote or review manipulation. (Read through a search result: the site blocked a direct read. Other sites mention a slow free queue and a paid faster review; not confirmed.) | List as free and proprietary, as an alternative to TinyPNG and Squoosh. [TODO: your account] |
| [FMHY](https://github.com/fmhy/edit) | Free only, no trials. Check it is not already in the wiki. Send by the feedback form, or a GitHub issue rather than a pull request, because they test each site themselves. Don't send many links at once. | Suggest for "Image Compressors", where Squoosh is listed. Note: the wiki also indexes piracy sites. [TODO: are you happy to be listed there?] |
| [Web Tools Weekly](https://webtoolsweekly.com/submit) | Newsletter for front-end developers. Web apps welcome; articles and tutorials are not. Send by X DM (open Mondays and Tuesdays) or Bluesky chat. | One short message about the `<picture>` markup and whole-site check. [TODO: your X or Bluesky account] |
| [DevHunt](https://devhunt.org/faq) | Developer tools only. Sign in; give name, website, description, logo, screenshots. A listing is free and permanent, with a **nofollow** link. A launch week costs $49 and makes the link dofollow. | Take the free listing. Skip the paid launch: paying for a followed link is against Google's link-spam policy. |
| [SaaSHub](https://www.saashub.com/services/submit) | Free submission; must be approved. Their FAQ asks owners to verify the product every 3 months for homepage consideration. Full form fields not seen. | Submit, then name the competitors. [TODO: account, if the form asks for one] |

## Launch sites

| Place | Rules | What to do |
|---|---|---|
| [Product Hunt](https://help.producthunt.com/en/articles/479557-how-to-post-a-product) | Personal account, not a company one; new accounts must first [get access to post](https://help.producthunt.com/en/articles/481909-how-can-i-get-access-to-post) (details not read). No hunter needed. [Featuring](https://help.producthunt.com/en/articles/9883485-product-hunt-featuring-guidelines) is their choice: useful, novel, well made, creative. Must be live. | One shot, so do it after the tool pages are stronger. [TODO: account and date] |
| [Uneed](https://www.uneed.best/pricing) | The free queue is paused until 1 January, then free again. Skipping the line is $39.99, or $19.99 for an assigned date. Account needed to save a product. | Join the free queue in January. Skip the paid options. |

## Communities

Join in before posting. These are for discussion, and say so.

| Place | Rules | What to do |
|---|---|---|
| [TabNews](https://www.tabnews.com.br/faq) (Brazil, in Portuguese) | Your own project is fine if the post is useful to readers: technical details, decisions, difficulties. A short pitch needs "Pitch" in the title and must still be useful. Purely commercial posts are banned, and so is deleting and reposting. | Best language match: the Portuguese WebP page is among Pare's best in Google. Write about how the in-browser encoders work. [TODO: do you write Portuguese, or who can check it?] |
| [Hacker News, Show HN](https://news.ycombinator.com/showhn.html) | [Show HNs are restricted for now](https://news.ycombinator.com/showlim) for people new to the site: take part first. Must be your own non-trivial work that people can try without signing up. Never ask for upvotes. **[No generated or AI-edited text](https://news.ycombinator.com/newsguidelines.html).** | Good fit, later. Write every word yourself. [TODO: HN account, and how active is it?] |
| [DEV](https://dev.to/terms) | Must be substantial, and not mainly for promotion or backlinks. **[AI-assisted posts](https://dev.to/guidelines-for-ai-assisted-articles-on-dev) must say so and must not promote your own business.** Posting mainly for backlinks can get you banned. | Only a real technical article, written by you. Idea: why capping workers at 8 fixed failed image resizes. |
| [Lobsters](https://lobste.rs/about) | Invitation only. No self-promotion in your first 70 days; after that, under a quarter of your activity. | Only if you want to be a member anyway. [TODO: do you know a member?] |
| Reddit: r/webdev, r/SideProject, r/InternetIsBeautiful, r/Wordpress | **Not verified.** Reddit could not be opened from here. Third-party guides say r/webdev takes project posts only on Showoff Saturday and removes ones that read like adverts. | [TODO: read each subreddit's rules in the sidebar before posting] |

## Low odds

| Place | Why |
|---|---|
| [awesome-wpo](https://github.com/davidsonfellipe/awesome-wpo) | Has an "Image Optimizers" section. Format: `- [Name](url) - Description.`, and run `awesome-lint`. But recent pull requests adding similar tools (Compresso, ImgFlow, ShrinkKit, MetaClean) were closed unmerged. |
| [awesome-wasm](https://github.com/mbasso/awesome-wasm) | "Demos" lists Squoosh. One link per pull request, at the bottom of the section. ImgFlow and an HEIC-to-JPG tool were closed unmerged in October. |
| [Tiny Tools Directory](https://tinytools.directory) | Submit by the form linked there. Leans towards artful, experimental tools; its GitHub copy was last updated in August 2024. |
| [Toools.design](https://www.toools.design) | For designers. Says it accepts under 4% of submissions. Submission rules not found. |
| [awesome-browser-based-tools](https://github.com/ZihangDong/awesome-browser-based-tools) | Pare fits its rules, but it had 1 star, 49 open issues and no update since May. |

## Not now: the rules rule Pare out

| Place | Rule |
|---|---|
| [NoSignups](https://github.com/BraveOPotato/NoSignups) | Tool must be open source, no sign-up, in the browser. Only the licence fails. The best reason to reconsider it. |
| [Lissy93/awesome-privacy](https://github.com/Lissy93/awesome-privacy/blob/main/.github/CONTRIBUTING.md) | Open-source licence, and a first stable release over 4 months old. Text must be written by a human. |
| [pluja/awesome-privacy](https://github.com/pluja/awesome-privacy/blob/main/misc/Contributing.md) | Accepts source-available code, but you must be able to build it yourself, and it wants 6 months of steady work and a real user base. Says it is not a place to get noticed. |
| [free-for-dev](https://github.com/ripienaar/free-for-dev) | No general toolbox sites or format converters. Closes AI-written pull requests. |
| [Design Resources for Developers](https://github.com/bradtraversy/design-resources-for-developers) | New submissions paused since 18 October 2026. |
| [BetaList](https://betalist.com/criteria) | For technology startups, with a sign-up or access path. Pare is a free tool with no accounts. |

## Avoid

Paid "submit to 100+ directories" services, bought links and link swaps. Google
treats links made to influence ranking as spam.

## Suggested order

1. GitHub fixes, then AlternativeTo, SaaSHub, DevHunt (free) and FMHY.
2. Web Tools Weekly.
3. TabNews, with a proper technical post.
4. Uneed's free queue in January.
5. Product Hunt, and Show HN once your account has some history.

[TODO: keep a date and result here for each submission.]
