import { render, screen } from '@testing-library/react-native';

import { JsonBlock } from '../json-block';

describe('JsonBlock', () => {
  test('pretty-prints JSON under its label', async () => {
    await render(<JsonBlock label="Request body" value={{ quotes: [{ id: 'q1' }] }} />);
    expect(screen.getByText('Request body')).toBeOnTheScreen();
    expect(screen.getByText(/"id": "q1"/)).toBeOnTheScreen();
  });

  test.each([
    [undefined, '(no body)'],
    [null, '(empty, null)'],
  ])('shows %p as %s', async (value, text) => {
    await render(<JsonBlock label="Response" value={value} />);
    expect(screen.getByText(text)).toBeOnTheScreen();
  });
});
