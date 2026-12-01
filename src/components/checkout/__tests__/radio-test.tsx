import { render, screen } from '@testing-library/react-native';

import { Radio } from '../radio';

describe('Radio', () => {
  test('shows a filled dot only when selected', async () => {
    const { toJSON } = await render(<Radio selected />);
    expect(JSON.stringify(toJSON())).toContain('"width":10');
    await render(<Radio selected={false} />);
    expect(JSON.stringify(screen.toJSON())).not.toContain('"width":10');
  });
});
