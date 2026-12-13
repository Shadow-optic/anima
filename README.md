# ANIMA

A website that gives a dog or cat a **Longevity Score** built on published veterinary research, and rates pet food from its label. Nutrition is the largest part of the Score, and the rated catalog is the base for a future food and treat store.

> "More life. More time. More of them."

## What runs today

| Area | What it does |
|---|---|
| Landing page (`/`) | Explains the Score and food ratings; no account needed to start. |
| Onboarding (`/onboarding`) | Five steps to a first Score, computed in the browser. |
| Score (`/(tabs)`) | The Score, the biggest opportunity to raise it, every factor with its calculation and sources, and a daily trend. |
| Nutrition | **Portion Autopilot** (a feeding plan that corrects itself from weigh-ins), meal and treat logging, weekly diet summary. |
| Shop | 44 real products graded A–E and ranked by fit for the pet, each linked to the source of its label data. Ordering is not open yet. |
| Food detail (`/food/[id]`) | Full rating breakdown, fit for the pet, daily portion and cost. |
| Rate a label (`/food/new`) | Type in any food's guaranteed analysis and ingredients and get a grade. |
| Care | Vet check-ups, dental, vaccines, parasite prevention, body condition, activity. |
| Share (`/share?d=…`) | Public Score card; link, downloadable image, device share sheet. |
| Science (`/science`) | Method, limits and every citation. |

## Run it

```bash
npm install
npm start          # dev server, opens the website
npm test           # engine tests
npm run typecheck
npm run build:web  # static site in dist/
```

With no configuration the site runs in **guest mode**: everything is saved in the visitor's browser.

## Beta analytics and feedback

Set `EXPO_PUBLIC_POSTHOG_KEY` (a PostHog project key) to send anonymous usage events; leave it unset to send nothing. Feedback from the beta bar goes to PostHog as `feedback_submitted`, or to `EXPO_PUBLIC_FEEDBACK_EMAIL` when analytics is off. Event list and the beta test are in `docs/STATUS.md`.

## Accounts and saved data (Supabase)

Supabase is the only backend.

1. Create a Supabase project.
2. Run the files in `supabase/migrations/` in order in the SQL editor (or `supabase db push`).
3. Copy `.env.example` to `.env` and fill in the project URL and anon key.
4. In Supabase → Authentication → URL configuration, set the site URL to where the site is hosted.

Once configured, sign-up and sign-in appear. When a guest creates an account, the pets, meals and care records they made in the browser are moved into the account.

Row level security restricts every table to its owner. The anon key is public by design.

## How it is put together

```
app/            Screens (Expo Router). Website first; the same code can build iOS and Android later.
components/     UI primitives, Score and food components, share card.
hooks/useData   All reads and writes. Screens never touch storage directly.
lib/repo/       Persistence: LocalRepo (browser) and SupabaseRepo (account), one interface.
shared/         Dependency-free engines, used by the app and the tests:
  food/rating     ANIMA Food Score (0–100, grade A–E) from label data
  food/real       Real catalog: label data with source links, maker facts, recalls found
  food/catalog    Sample products, used only by the tests
  nutrition/autopilot Portion Autopilot engine
  score/longevity Longevity Score engine (anima-v2.0)
  score/evidence  Every citation and the stated limits of each factor
  nutrition/energy Calorie targets and dry-matter maths
  constants/breeds Breed life expectancy and reference data
  share/card      Share-link encoding and validation
supabase/       Database schema and security policies.
tests/          Engine tests.
legacy/         Earlier backend, research code and mocked screens. Not built.
docs/           Status, and the original strategy documents (docs/vision).
```

## The two scores

**Longevity Score (0–999).** Nutrition 25%, body condition 20%, breed baseline 20%, life stage 15%, preventive care 10%, activity 10%. Factors without data sit at a neutral 50 and are labelled as placeholders. It is a wellness index, not a lifespan prediction.

**Food Score (0–100, A–E).** Complete-and-balanced statement 30, nutrient profile on a dry-matter basis 30, ingredients 15, maker transparency 15, recall record 10, then adjusted for the individual pet. Food quality is 55% of the nutrition factor.

The weights are judgement calls informed by the evidence; they have not been fitted to outcome data. `shared/score/evidence.ts` and the `/science` page give the sources and say where the evidence is thin.

## Deploying

The build is a static single-page site. Any static host works as long as unknown paths fall back to `index.html`:

- **Vercel / Netlify / Cloudflare Pages:** `vercel.json` and `public/_redirects` are included. Set the three `EXPO_PUBLIC_*` variables in the host's build settings.
- **Docker:** `docker build --build-arg EXPO_PUBLIC_SUPABASE_URL=… --build-arg EXPO_PUBLIC_SUPABASE_ANON_KEY=… -t anima .` serves the site with nginx on port 8080.

## Portion Autopilot

Feeding guides come from an equation for the average animal, and individual needs vary widely around it. Autopilot treats the equation as a first guess: feed a measured portion, weigh every two weeks, and it proposes 10% less, 10% more or no change against the safe rate from the AAHA weight-management guidelines. Each applied step becomes the pet's personal calorie factor. It checks logged intake before blaming the plan, never plans below a floor, does not restrict growing animals, and refers unexplained weight change to a vet. Engine: `shared/nutrition/autopilot.ts`.

## The real catalog

`shared/food/real/` holds 44 products from 28 brands. Each was transcribed from the maker's product page or label PDF (a retailer listing where the maker shows no label), and carries its source URL and the date it was read. Where a maker does not publish a value, the product's `note` says what was assumed, and the app shows that note.

Keeping it honest:
- Recipes change. The data is a snapshot from 24 Nov 2026 and needs a refresh process before it is relied on commercially.
- Maker facts count only when the company states them. Recalls count only when found on FDA listings; "none found" is scored as unknown.
- Publishing grades for named brands carries legal exposure if a figure is wrong. Have the catalog reviewed before a public launch.

Selling still needs checkout, prices, inventory and a recall feed. See `docs/STATUS.md`.
