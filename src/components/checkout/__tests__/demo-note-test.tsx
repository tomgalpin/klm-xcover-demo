import { render, screen } from '@testing-library/react-native';

import { DemoNote } from '../demo-note';

test('shows the presenter note with a clear title', async () => {
  await render(<DemoNote note="Confirm returned HTTP 503 after 3 attempts." />);
  expect(screen.getByText('Demo note · how the app handled an XCover error')).toBeOnTheScreen();
  expect(screen.getByText('Confirm returned HTTP 503 after 3 attempts.')).toBeOnTheScreen();
});
