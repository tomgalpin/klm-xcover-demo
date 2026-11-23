# KLM × XCover: ancillary insurance prototype

This is a mock KLM booking checkout that offers XCover travel insurance through the **live XCover Offers API**. It runs on web and on iOS/Android from one Expo (React Native) codebase.

> Work in progress. The full setup guide, architecture diagram and AI-methodology notes will be added before submission.

## Quick start (web)

```bash
npm install
cp .env.example .env.local   # then add your XCover sandbox credentials
npm run web
```

Visit `/api/health` to check that the credentials are configured. It reports only whether each one is set, never the value.

## Project layout
- `src/app/`: screens, plus server-only API routes (`api/*+api.ts`) that sign the XCover requests
- `src/lib/xcover/`: the XCover integration: signing, client and types
- `docs/xcover-api-notes.md`: API reference notes
- `PLAN.md`: milestones
- `BUILD_LOG.md`: how the prototype was built with AI
