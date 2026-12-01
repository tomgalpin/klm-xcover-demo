import { render, screen } from '@testing-library/react-native';

import { DetailRow } from '../detail-row';

test('DetailRow shows a label and a bold value', async () => {
  await render(<DetailRow label="Policy reference" value="WFW2V-82ZZK-INS" />);
  expect(screen.getByText('Policy reference')).toBeOnTheScreen();
  expect(screen.getByText('WFW2V-82ZZK-INS')).toHaveStyle({ fontWeight: '700' });
});
