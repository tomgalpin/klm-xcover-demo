# KLM × XCover: ancillary insurance prototype

A mock KLM booking checkout that offers travel insurance through the **live XCover Offers API** (sandbox). One Expo (React Native) codebase runs on the **web** and on **iOS/Android**, showing that KLM could use a single integration for KLM.com and the KLM app.

What it demonstrates:

| Brief requirement | Where to see it |
|---|---|
| Live coverage for a sample itinerary (AMS ⇄ JFK return, 2 passengers) | Checkout screen, "Travel protection Offer" |
| Opt in or decline | The offer's options; Pay is blocked until the traveller chooses |
| Pricing in two EMEA markets | "Booking from" switch: Netherlands · EUR / United Kingdom · GBP |
| Request and response visible to stakeholders | **API inspector** at the bottom of each screen |
| Web and in-app | Same code on web and the iOS simulator |

Beyond the brief:
- **Insurance never blocks the ticket sale.** If XCover is slow or down, the offer is hidden and the flights can still be paid for. Use the **Demo controls** to simulate a timeout, an outage, or a failed confirm.
- **Safe retries.** Confirm uses an idempotency key, so a retry or double-tap can never create a second policy.
- **Data minimisation.** No personal data is sent to XCover until the traveller opts in.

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
2. Switch **Booking from** to the UK: a new offer at **£165.41**.
3. Choose **Travel Comprehensive**: the total updates. Or choose **Travel without protection** to see XCover's decline warning.
4. **Pay** (simulated Adyen payment) → the policy is confirmed → the **confirmation** screen shows the policy reference (`XXXXX-XXXXX-INS`) and links to the policy wording and certificate.
5. Open the **API inspector** to see each call's URL, headers (signature hidden), request, response and latency.
6. In **Demo controls**, choose *Offer times out*, *Offer API down* or *Confirm fails* to see the fallbacks.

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
- **Pay order:** payment is authorised first; the policy is confirmed only after payment succeeds. If confirm fails, the flights are still booked and the traveller isn't charged for cover.
- **Validation:** offer and quote ids must be UUIDs. They go into a URL our server signs, so anything else is rejected before signing.

## File structure

```
.
├── src/
│   ├── app/                        # Expo Router: every file is a screen or an API route
│   │   ├── _layout.tsx             # Root navigator
│   │   ├── index.tsx               # Checkout screen
│   │   ├── confirmation.tsx        # Confirmation screen
│   │   └── api/                    # Server-only API routes (hold the XCover secret)
│   │       ├── offer+api.ts        #   POST /api/offer
│   │       ├── confirm+api.ts      #   POST /api/confirm
│   │       ├── opt-out+api.ts      #   POST /api/opt-out
│   │       └── health+api.ts       #   GET  /api/health
│   ├── components/
│   │   ├── api-inspector.tsx       # Shows every XCover call
│   │   ├── ui.tsx                  # Card, Button, Badge
│   │   └── checkout/               # Header, market switch, trip, offer, price, demo controls
│   ├── lib/
│   │   ├── xcover/                 # The XCover integration (no React; reusable)
│   │   │   ├── sign.ts             #   Request signing (HMAC-SHA512)
│   │   │   ├── client.ts           #   API client: timeouts, retries, idempotency, redaction
│   │   │   ├── service.ts          #   Offer / confirm / opt-out, live or mock
│   │   │   ├── travel-context.ts   #   Itinerary → XCover request
│   │   │   ├── types.ts            #   API types
│   │   │   ├── config.ts           #   Reads credentials from env vars
│   │   │   ├── offer.ts            #   Reading an offer response
│   │   │   ├── mock.ts             #   Mock mode (no credentials)
│   │   │   ├── simulate.ts         #   Demo fault injection
│   │   │   └── fixtures/           #   Real sandbox responses (NL, GB) used by tests
│   │   ├── booking/itinerary.ts    # Markets, sample trip, PNRs
│   │   ├── api.ts                  # App → our API routes
│   │   ├── checkout-store.ts       # Shared state (PNR, call log, result)
│   │   ├── format.ts               # Money, dates, rich text
│   │   └── validation.ts           # UUID check
│   ├── constants/theme.ts          # Colours and spacing
│   └── test-utils/fixtures.ts      # Shared test data
├── __tests__/                      # API route and screen tests
├── scripts/smoke.ts                # One live create-offer call from the terminal
├── docs/xcover-api-notes.md        # API notes, including the travel schema we found
├── BUILD_LOG.md                    # How this was built with AI: decisions, corrections, checks
├── .env.example                    # Credential template
├── jest.setup.ts                   # Test setup (tests never call the real API)
└── app.json, package.json, tsconfig.json
```

Unit tests live next to the code in `__tests__/` folders.

## Testing

```bash
npm test                 # 277 tests, about 10 seconds
npm run test:coverage    # with a coverage report
npm run typecheck        # TypeScript
npm run lint             # ESLint
```

**277 tests in 27 suites. Coverage: 100% of statements, branches, functions and lines.**

| Layer | Tested |
|---|---|
| XCover integration | Signing (checked against Cover Genius's Python reference), timeouts, retries, idempotency, redaction, mock mode, demo faults, request mapping |
| API routes | Every validation rule, including path-injection attempts rejected before anything is signed |
| Components | All of them, including the inspector's LIVE / MOCK / SIMULATED labels |
| Screens | Full checkout → confirmation flows with real navigation (Expo Router testing library) |

Tests use real sandbox responses as data and never call the real API. The tests found three bugs during development; they're described in [BUILD_LOG.md](BUILD_LOG.md).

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
| **Claude Code** | Used to build the prototype. Prompts, mistakes and how each was checked are in [BUILD_LOG.md](BUILD_LOG.md). |

## Known limitations

- **Payments are simulated.** A real build would authorise with Adyen, confirm the policy, then capture.
- **Sandbox content:** the NL market requests Dutch (`nl`), but the sandbox returns English. The disclaimer also asks Dutch travellers to confirm UK residency. Both come from the sandbox's content configuration.
- **Not built yet:** syncing cancellations and changes from the PSS (XCover supports cancel/modify with a refund preview) and claim-status webhooks (XClaim).
- **Production native builds** need the hosted server address set as expo-router's `origin`. Development works without it.
- **Sandbox rate limit:** test keys allow 2 requests per second.
