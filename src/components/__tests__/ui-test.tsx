import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { Linking, Pressable, Text } from 'react-native';

import { Badge, Button, Card, ExternalLink } from '../ui';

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

describe('ExternalLink', () => {
  afterEach(() => jest.restoreAllMocks());

  test('is announced as a link and opens the URL', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(<ExternalLink url="https://xcover.example/claim" label="Make a claim →" />);
    await userEvent.press(screen.getByRole('link', { name: 'Make a claim →' }));
    expect(openURL).toHaveBeenCalledWith('https://xcover.example/claim');
  });

  test('does not also trigger a pressable parent (e.g. selecting a product card)', async () => {
    jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const onCardPress = jest.fn();
    const stopPropagation = jest.fn();
    await render(
      <Pressable onPress={onCardPress}>
        <ExternalLink url="https://xcover.example/pds" label="Policy wording (PDS)" />
      </Pressable>,
    );
    await fireEvent.press(screen.getByRole('link'), { stopPropagation });
    expect(stopPropagation).toHaveBeenCalled();
    expect(onCardPress).not.toHaveBeenCalled();
  });

  test('a URL that cannot be opened fails quietly: the rejection is handled, not left unhandled', async () => {
    const failure = Promise.reject(new Error('No app can open this URL'));
    const handled = jest.spyOn(failure, 'catch');
    jest.spyOn(Linking, 'openURL').mockReturnValue(failure);
    await render(<ExternalLink url="bad://url" label="Certificate of insurance" />);
    await userEvent.press(screen.getByRole('link'));
    expect(handled).toHaveBeenCalled();
  });
});
