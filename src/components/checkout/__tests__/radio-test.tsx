import { render, screen } from '@testing-library/react-native';

import { Radio } from '../radio';

describe('Radio', () => {
  test('shows the inner dot when selected', async () => {
    await render(<Radio selected />);
    const circle = screen.toJSON() as { children: unknown[] | null };
    expect(circle.children).toHaveLength(1);
  });

  test('is an empty circle when not selected', async () => {
    await render(<Radio selected={false} />);
    const circle = screen.toJSON() as { children: unknown[] | null };
    expect(circle.children ?? []).toHaveLength(0);
  });
});
