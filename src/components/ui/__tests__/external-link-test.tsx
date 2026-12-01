import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { Linking, Pressable } from 'react-native';

import { ExternalLink } from '../external-link';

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
