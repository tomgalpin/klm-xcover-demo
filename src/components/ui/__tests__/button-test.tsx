import { render, screen, userEvent } from '@testing-library/react-native';

import { Button } from '../button';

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
