import { render, screen, userEvent } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Badge, Button, Card } from '../ui';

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

describe('Button', () => {
  test('is an accessible button that calls onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Pay € 1.298,00" onPress={onPress} />);
    await userEvent.press(screen.getByRole('button', { name: 'Pay € 1.298,00' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('does not call onPress when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Processing payment…" onPress={onPress} disabled />);
    await userEvent.press(screen.getByText('Processing payment…'));
    expect(onPress).not.toHaveBeenCalled();
  });

  test('renders the secondary variant', async () => {
    await render(<Button label="Start a new booking" onPress={() => {}} variant="secondary" />);
    expect(screen.getByRole('button', { name: 'Start a new booking' })).toBeOnTheScreen();
  });
});

describe('Badge', () => {
  test.each(['live', 'mock', 'neutral'] as const)('renders the %s tone', async (tone) => {
    await render(<Badge label={`${tone.toUpperCase()} BADGE`} tone={tone} />);
    expect(screen.getByText(`${tone.toUpperCase()} BADGE`)).toBeOnTheScreen();
  });
});
