import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Card } from '../card';

describe('Card', () => {
  test('renders its title and children', async () => {
    await render(
      <Card title="Price summary">
        <Text>Body</Text>
      </Card>,
    );
    expect(screen.getByText('Price summary')).toBeOnTheScreen();
    expect(screen.getByText('Body')).toBeOnTheScreen();
  });

  test('renders without a title', async () => {
    await render(
      <Card>
        <Text>Only body</Text>
      </Card>,
    );
    expect(screen.getByText('Only body')).toBeOnTheScreen();
  });
});
