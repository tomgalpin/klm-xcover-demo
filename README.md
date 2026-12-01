# KLM & XCover: ancillary insurance prototype

A mock KLM booking checkout that offers travel insurance through the **live XCover Offers API** (sandbox). One Expo (React Native) codebase runs on the **web** and on **iOS/Android**, showing that KLM could use a single integration for KLM.com and the KLM app.

What it demonstrates:

| Brief requirement | Where to see it |
|---|---|
| Live coverage for a sample itinerary (AMS ⇄ JFK return, 2 passengers) | Checkout screen, "Travel protection Offer" |
| Pricing and eligibility based on the itinerary | **Sample booking** picker: 5 trips with different routes, lengths, costs and travellers (one-way, children, seniors), each priced live by XCover |
| Opt in or decline | The offer's options; Pay is blocked until the traveller chooses |
| Pricing in two EMEA markets | "Booking from" switch: Netherlands · EUR, United Kingdom · GBP, plus **Sweden · SEK** as a third currency through the same integration |
| Request and response visible to stakeholders | **API inspector** at the bottom of each screen |
| Web and in-app | Same code on web and the iOS simulator |

Beyond the brief:
- **Insurance never blocks the ticket sale.** If XCover is slow or down, the offer is hidden and the flights can still be paid for. Use the **Demo controls** to simulate a timeout, an outage, or a failed confirm.
- **Safe retries.** Confirm uses an idempotency key, so a retry or double-tap can never create a second policy.
- **Data minimisation.** No personal data is sent to XCover until the traveller opts in.
- **Click to claim.** The confirmation links straight into XCover's claims form for that policy, using the `fnol_link` from XCover's confirm response.


## Screenshots

Live sandbox data on both platforms.

| Web: checkout (Netherlands, EUR) | iOS simulator: Cape Town family of 4 (Sweden, SEK) |
|---|---|
| <img src="screenshots/web-checkout-nl.png" width="460" alt="Web checkout with the live XCover offer in EUR"> | <img src="screenshots/ios-checkout-se.png" width="300" alt="The checkout on the iOS simulator, booking from Sweden in SEK"> |

| Web: Cape Town family of 4 (United Kingdom, GBP) | Web: Dubai, 2 adults and a child (Sweden, SEK) |
|---|---|
| <img src="screenshots/web-checkout-uk.png" width="460" alt="Web checkout with the live XCover offer in GBP"> | <img src="screenshots/web-checkout-se.png" width="460" alt="Web checkout with the live XCover offer in Swedish kronor"> |

| Web: confirmation and API inspector (Sweden, SEK) |
|---|
| <img src="screenshots/web-confirmation.png" width="460" alt="Confirmed policy in SEK and the API inspector showing the live confirm call"> |

---

## Run it locally on the web

**Prerequisites:** Node.js 22.13+, 24.3+ or 26+ (tested with 26.8), and npm.

```bash
npm install
cp .env.example .env.local   # then fill in the XCover sandbox credentials (below)
npm run web                  # opens http://localhost:8081
```

`.env.local` (gitignored; read only by the server, never bundled into the app):

```bash
XCOVER_API_KEY=…
XCOVER_API_SECRET=…
XCOVER_PARTNER_CODE=…
XCOVER_BASE_URL=https://api.xcover-staging.com/xcover
XCOVER_SCHEMA=travel-cse-interview
```

**Without credentials** the app runs in **mock mode**: realistic responses shaped like the real API, labelled **MOCK DATA** in the header and **MOCK** in the API inspector. With credentials the header reads **XCOVER SANDBOX · LIVE**.

To check the setup, open [http://localhost:8081/api/health](http://localhost:8081/api/health). It reports `live` or `mock` and which variables are set, never their values.

## Run it locally on the iOS simulator

**Prerequisites:** macOS with Xcode and at least one iOS simulator installed.

```bash
npm run ios
```

This starts the dev server, boots the simulator and installs **Expo Go** on it the first time. The app calls the same API routes on the dev server, so the same `.env.local` applies.

If the web server is already running, you can open the app on a booted simulator instead:

```bash
xcrun simctl openurl booted exp://127.0.0.1:8081
```

Android (`npm run android`, needs an Android emulator) uses the same code but **has not been tested**.

## Demo walkthrough

1. **Checkout** loads with a new booking reference (PNR) and requests a live offer: **€ 162,22** for both travellers.
2. Switch **Booking from** to the UK: a new offer at **£165.41**. Then Sweden: **1 837,55 kr**. Same code and endpoints; only the market's currency, language and country change. Adding a market is one entry in `MARKETS` (plus the fares, which in production come from KLM's booking system).
3. Switch **Sample booking** to see XCover price each trip live:

   | Trip | Ticket (NL) | Premium (NL) |
   |---|---|---|
   | New York · 2 adults | € 1.298 | € 162,22 |
   | Barcelona · one-way · 1 adult | € 139 | € 11,22 |
   | Dubai · 2 adults, 1 child | € 2.385 | € 203,48 |
   | Cape Town · family of 4 | € 4.920 | € 479,64 |
   | Lisbon · 2 seniors | € 418 | *Not eligible* ("Policy does not cover seniors"): the offer is hidden and the flights still sell |

   Live prices can move slightly between calls.
4. Choose **Travel Comprehensive**: the total updates. Or choose **Travel without protection** to see XCover's decline warning.
5. **Pay** (simulated Adyen payment) → the policy is confirmed → the **confirmation** screen shows the policy reference (`XXXXX-XXXXX-INS`), links to the policy wording and certificate, and **Make a claim**, which opens XCover's claims form for that policy.
6. Open the **API inspector** to see each call's URL, headers (signature hidden), request, response and latency.
7. In **Demo controls**, choose *Offer times out*, *Offer API down* or *Confirm fails* to see the fallbacks. After Pay, a dashed **Demo note** on the confirmation explains how the app handled the error (built from the real response: status, attempts, outcome). Travellers never see it.

## How it works

```
 Web browser / iOS app                 Our server (Expo API routes)              XCover
 ─────────────────────                 ───────────────────────────               ──────
 Mock KLM checkout       ──/api/offer──▶  build request from the itinerary  ──▶  Create offer
 (market, choice, Pay)   ─/api/confirm─▶  sign (HMAC-SHA512), idempotency   ──▶  Confirm offer
 API inspector           ─/api/opt-out─▶  timeouts, retries, redaction      ──▶  Opt out
                          ◀── exchange (request + response, secrets removed)
```

- **The secret never leaves the server.** The app only talks to our own `/api/*` routes, which sign each XCover request.
- **The server holds the itinerary** (standing in for KLM's PSS). The app sends only the market and the PNR, so it can't change prices or passengers.
- **Pay order:** payment is authorised first; the policy is confirmed only after payment succeeds. Confirm is retried (including timeouts) with the same idempotency key, so it can never create two policies.
- **Confirm outcomes:** if XCover rejects the confirm, the flights are still booked and the traveller isn't charged for cover. If XCover never answers, the policy may still exist, so the app shows it as **pending** rather than failed.
- **After paying,** the checkout is replaced by the confirmation, so going back can't pay the same booking twice.
- **Validation:** offer and quote ids must be UUIDs. They go into a URL our server signs, so anything else is rejected before signing.

## Project Layout

```
.
├── /src                                     => app source (Expo Router + React Native, web and native)
│     ├── /app                               => Expo Router: every file is a screen or an API route
│     │     ├── /api                         => server-only API routes; the only code that holds the XCover secret
│     │     │     ├── confirm+api.ts         => POST /api/confirm: confirms cover after payment; UUID-only ids
│     │     │     ├── health+api.ts          => GET /api/health: live or mock mode, which env vars are set
│     │     │     ├── offer+api.ts           => POST /api/offer: gets an offer for the booking
│     │     │     └── opt-out+api.ts         => POST /api/opt-out: records a decline
│     │     ├── _layout.tsx                  => root navigator (stack, no headers)
│     │     ├── confirmation.tsx             => route `/confirmation`: booking, insurance outcome, API inspector
│     │     └── index.tsx                    => route `/`: creates the PNR on the client, then shows the checkout
│     ├── /components                        => UI components
│     │     ├── /checkout                    => checkout building blocks
│     │     │     ├── checkout-view.tsx      => the checkout: offer, choosing, Pay, outcome logic
│     │     │     ├── demo-controls.tsx      => presenter-only fault switches (timeout, outage, confirm fails)
│     │     │     ├── demo-note.tsx          => presenter-only note: how the app handled an XCover error
│     │     │     ├── header.tsx             => KLM header with LIVE / MOCK DATA badge
│     │     │     ├── market-switcher.tsx    => market tiles: Netherlands · EUR / United Kingdom · GBP / Sweden · SEK
│     │     │     ├── price-row.tsx          => one line of the price summary
│     │     │     ├── price-summary.tsx      => flights + cover = total
│     │     │     ├── protection-offer.tsx   => the offer, rendered from XCover's content; opt in / decline
│     │     │     ├── radio.tsx              => radio circle for the offer options
│     │     │     ├── segment-row.tsx        => one flight: date, flight number, local times
│     │     │     ├── trip-summary.tsx       => flights, local times, passengers
│     │     │     └── trip-switcher.tsx      => sample booking picker (5 trips)
│     │     ├── /confirmation                => the confirmation screen
│     │     │     ├── confirmation-view.tsx  => booking, insurance outcome, demo note, API inspector
│     │     │     ├── detail-row.tsx         => label and bold value row
│     │     │     └── protection-result.tsx  => protected / pending / failed / declined card
│     │     ├── /inspector                   => the API inspector
│     │     │     ├── api-inspector.tsx      => every XCover call: status, latency, headers, request, response
│     │     │     ├── exchange-row.tsx       => one call: summary row that expands to the details
│     │     │     └── json-block.tsx         => labelled, scrollable JSON
│     │     └── /ui                          => shared UI pieces
│     │           ├── badge.tsx              => LIVE / MOCK / SIMULATED pill
│     │           ├── button.tsx             => primary and secondary buttons
│     │           ├── card.tsx               => white bordered section with a title
│     │           └── external-link.tsx      => accessible link to an external page
│     ├── /constants
│     │     └── theme.ts                     => colours, spacing, radius, monospace font
│     └── /lib                               => logic with no React (except the store hook)
│           ├── /booking
│           │     └── itinerary.ts           => markets, 5 sample trips with fares, PNR helpers (stands in for the PSS)
│           ├── /xcover                      => the XCover integration: reusable, framework-free
│           │     ├── /fixtures              => real sandbox responses used by tests
│           │     │     ├── offer-GB.json
│           │     │     ├── offer-NL.json
│           │     │     └── offer-SE.json
│           │     ├── client.ts              => API client: timeouts, retries, idempotency, redaction; never throws
│           │     ├── config.ts              => reads XCOVER_* env vars; null means mock mode
│           │     ├── endpoints.ts           => XCover API paths, shared by live and mock (ids URL-encoded)
│           │     ├── mock.ts                => mock responses when there are no credentials (same paths as live)
│           │     ├── offer.ts               => reads an offer: content per product, formatted price
│           │     ├── service.ts             => offer / confirm / opt-out, live or mock, with demo faults
│           │     ├── sign.ts                => request signing (HMAC-SHA512 over the Date header)
│           │     ├── simulate.ts            => demo faults injected beneath the real client
│           │     ├── travel-context.ts      => itinerary → create-offer request (no personal data)
│           │     └── types.ts               => XCover request / response types
│           ├── api-routes.ts                => our API route URLs (/api/offer, /api/confirm, /api/opt-out)
│           ├── api.ts                       => app → our API routes (never XCover directly)
│           ├── checkout-store.ts            => shared state: PNR, call log, checkout result
│           ├── demo-note.ts                 => wording for the demo note, built from the real response
│           ├── format.ts                    => money, dates, local times, rich text → plain text
│           └── validation.ts                => isUuid(): blocks path injection into signed URLs
├── /scripts
│     └── smoke.ts                           => `npm run smoke -- NL|GB`: one live create-offer call
├── /screenshots                             => README screenshots (web and iOS simulator)
├── /assets                                  => app icons and splash image
├── .env.example                             => credential template; copy to .env.local (gitignored)
├── .gitignore
├── app.json                                 => Expo config (web output: server, for API routes)
├── eslint.config.js
├── jest.setup.ts                            => test setup: clears XCOVER_* so tests never call the real API
├── package-lock.json
├── package.json                             => scripts: web / ios / android / test / typecheck / lint / smoke
├── README.md
└── tsconfig.json                            => strict TypeScript, @/ path alias
```

Tests live in `__tests__/` folders next to the code they test.

## Testing

```bash
npm test                 # 393 tests, about 10 seconds
npm run test:coverage    # with a coverage report
npm run typecheck        # TypeScript
npm run lint             # ESLint
```

**393 tests in 43 suites. Coverage: 100% of statements, branches, functions and lines.**

| Layer | Tested |
|---|---|
| XCover integration | Signing (checked against Cover Genius's Python reference), timeouts, retries, idempotency, redaction, mock mode, demo faults, request mapping |
| API routes | Every validation rule, including path-injection attempts rejected before anything is signed |
| Components | All of them, including the inspector's LIVE / MOCK / SIMULATED labels |
| Screens | Full checkout → confirmation flows with real navigation (Expo Router testing library) |

Tests use real sandbox responses as data and never call the real API. Writing them found three real bugs, and each fix has a test that fails without it.

To make one live call from the terminal (needs `.env.local`):

```bash
npm run smoke -- NL      # or GB
```

## Technologies and why

| Technology | Why |
|---|---|
| **Expo (SDK 58) + React Native 0.88** | One codebase for web and iOS/Android. KLM's brief asks for insurance in both the web and in-app booking journeys; this shows one integration serving both. |
| **Expo Router API routes** | A small server in the same project. It holds the XCover secret and signs requests, so credentials never reach the browser or the app, with no separate backend to deploy. |
| **TypeScript 6 (strict)** | XCover's request and response shapes are typed, and the types were checked against real sandbox responses. |
| **Web Crypto** for signing | Built into Node, Expo and edge runtimes, so signing works anywhere without a crypto library. |
| **Custom offer UI** (not CG Elements) | Cover Genius's drop-in widget is web-only and in alpha. Building the offer from the API response works on web and native and keeps the UI fully driven by XCover's content. |
| **Jest + jest-expo + React Native Testing Library** | Expo's recommended testing setup; tests run the real components and navigation. |
| **expo-crypto** | Random UUIDs for idempotency keys on web and native. |
| **Claude Code** | Used to build the prototype. Generated code was checked against Cover Genius's reference implementation, live sandbox responses and the test suite. |

## Known limitations

- **Payments are simulated.** A real build would authorise with Adyen, confirm the policy, then capture. When confirm fails, the prototype doesn't model voiding the insurance part of the payment.
- **Pending policies aren't reconciled.** A real build would check them afterwards (by the idempotency key or XCover's booking webhooks) and email the traveller.
- **Sandbox content:** the NL and Swedish markets request Dutch (`nl`) and Swedish (`sv`), but the sandbox returns English. The disclaimer also asks every traveller to confirm UK residency. Both come from the sandbox's content configuration.
- **Markets the sandbox doesn't cover:** US, Canada and Switzerland return "No offers found" (422) for this partner. Adding one of those would just hide the offer, like the Lisbon trip.
- **Not built yet:** syncing cancellations and changes from the PSS (XCover supports cancel/modify with a refund preview) and claim-status webhooks (XClaim). Starting a claim is covered by the **Make a claim** link.
- **Production native builds** need the hosted server address set as expo-router's `origin`. Development works without it.
- **Sandbox rate limit:** test keys allow 2 requests per second. The checkout waits 250ms after a market change and cancels superseded requests, so rapid switching sends one request.
