import { render, screen } from '@testing-library/react-native';

import { Badge } from '../badge';

describe('Badge', () => {
  test.each(['live', 'mock', 'neutral'] as const)('renders the %s tone', async (tone) => {
    await render(<Badge label={`${tone.toUpperCase()} BADGE`} tone={tone} />);
    expect(screen.getByText(`${tone.toUpperCase()} BADGE`)).toBeOnTheScreen();
  });
});
