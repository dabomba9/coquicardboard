# eBay Marketplace Insights API — access request

Draft for Dustin Reed to review, edit and send. Nothing here has been sent.

**Where to send it:** eBay Developers Program → Support → "Contact us" / open a
ticket against the Buy APIs, or reply on the Marketplace Insights application
form if you have one open. The API is limited-release, so access is granted per
application rather than self-service.

**Facts checked on 3 December 2026**, so they're accurate on the day of writing:

- production keyset issues tokens fine for `api_scope` (Browse)
- `api_scope/buy.marketplace.insights` returns
  `400 invalid_scope — "exceeds the scope granted to the client"`
- 25,212 cards catalogued; 15,236 (60%) have no image
- 11,137 price lookups attempted against Browse; **9,232 (83%) found no
  comparable active listing at all**
- 216 serial-numbered cards, which is where the gap concentrates

Swap in your own contact details and application ID where marked.

---

**Subject:** Marketplace Insights API access request — Coqui Cardboard (sports card catalogue)

Hello,

I'd like to request access to the Marketplace Insights API for my production
keyset (App ID: `<YOUR APP ID>`).

**What the application is.** Coqui Cardboard (https://coquicardboard.com) is a
catalogue and collection tracker for sports cards — currently 25,212 Michael
Jordan, Kobe Bryant, Roberto Clemente and Harmon Killebrew cards. Collectors
browse the catalogue, mark what they own, and see what their collection is
worth. It already uses the Browse API, through an OAuth client-credentials flow,
to find current listings for a card and derive an indicative value.

**Why Browse alone isn't sufficient.** Current listings answer "what is someone
asking today", which for most of this catalogue is nothing at all. Of 11,137
price lookups made against Browse, **9,232 — 83% — returned no comparable
active listing**, so those cards show no value to the user. The gap is worst
exactly where collectors most want a number: serial-numbered parallels. A card
numbered to 230 copies may have no active listing for months, while having sold
several times in the last year.

Where listings do exist, asking prices are a poor guide: a single optimistic
listing becomes the only data point for a card. Sold prices would let the site
show what collectors actually paid, which is both more useful and more honest.

**What I would do with it.** One `item_sales/search` call per card, at most once
a day, taking the median of recent sold prices for that exact card, stored
against the card and shown as its value. I'd use the sold data in preference to
asking prices wherever it exists, and fall back to Browse where it doesn't.
Volume would be in the low thousands of calls per day at most, and I'm happy to
work within whatever rate limit you consider appropriate.

The integration is already written against the documented endpoint
(`/buy/marketplace_insights/v1_beta/item_sales/search`) and handles the
no-access case by falling back to Browse, so nothing breaks while access is
pending — it simply shows less. Granting the scope is the only thing missing.

**On attribution and traffic.** Every card page already links out to eBay search
and listings, and the codebase supports eBay Partner Network tracking (it is
built but not yet enabled — I'd be glad to enable it as part of this). Sold-price
data would be presented as eBay-sourced, with the usual attribution, and I'm
happy to follow whatever display requirements come with the API.

I'm the sole developer and can be reached at `<YOUR EMAIL>` for anything you
need — use case detail, traffic estimates, or a walkthrough of the integration.

Thank you for considering it.

Dustin Reed
Coqui Cardboard — https://coquicardboard.com

---

## Notes before sending

- **Fill in the App ID** from your eBay developer account (the production
  client ID). I haven't put it in this file — it lives in `.env.local` as
  `EBAY_CLIENT_ID` and shouldn't be committed.
- **The affiliate paragraph is deliberately hedged.** `NEXT_PUBLIC_EBAY_CAMPID`
  is not set, so the site is not currently an active EPN affiliate. The draft
  says the support is built but not enabled, which is true. Don't let anyone
  edit that into a claim of active affiliate traffic.
- **The 83% figure is the strongest point in the request** — it is the
  difference between "I would like nicer data" and "the available API cannot
  answer the question for most of my catalogue".
- If they ask for traffic numbers, be straightforward: the site is small. The
  case rests on the catalogue's size and the nature of the gap, not volume.
