// Global test setup (runs after the test framework is installed).

// Tests never talk to the real XCover API: clear any credentials Expo loaded from
// .env.local so server code runs in mock mode unless a test configures it explicitly.
for (const name of ['XCOVER_API_KEY', 'XCOVER_API_SECRET', 'XCOVER_PARTNER_CODE', 'XCOVER_BASE_URL', 'XCOVER_SCHEMA']) {
  delete process.env[name];
}

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Real UUIDs, so ids pass the same validation as in the app.
jest.mock('expo-crypto', () => ({ randomUUID: () => require('node:crypto').randomUUID() }));
