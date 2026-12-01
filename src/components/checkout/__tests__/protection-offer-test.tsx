import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { MARKETS, type Market } from '@/lib/booking/itinerary';
import type { OfferResponse } from '@/lib/xcover/types';
import { liveOffer } from '@/test-utils/fixtures';

import { ProtectionOffer, type OfferState, type Selection } from '../protection-offer';

function renderOffer(
  props: Partial<{
    state: OfferState;
    market: Market;
    selection: Selection;
    onSelect: (s: Selection) => void;
    showRequired: boolean;
    orderTotal: string;
    travellerCount: number;
  }> = {},
) {
  return render(
    <ProtectionOffer
      state={{ status: 'ready', offer: liveOffer('NL') }}
      market={MARKETS.NL}
      selection={null}
      onSelect={() => {}}
      showRequired={false}
      orderTotal="€ 1.298,00"
      travellerCount={2}
      {...props}
    />,
  );
}

afterEach(() => jest.restoreAllMocks());

describe('ProtectionOffer: states', () => {
  test('shows a loading state while the offer is fetched', async () => {
    await renderOffer({ state: { status: 'loading' } });
    expect(screen.getByText('Protect your trip')).toBeOnTheScreen();
    expect(screen.getByText('Finding cover for your trip…')).toBeOnTheScreen();
  });

  test('renders nothing when no offer is available, so checkout is never blocked', async () => {
    await renderOffer({ state: { status: 'unavailable' } });
    expect(screen.toJSON()).toBeNull();
  });
});

describe('ProtectionOffer: live content from XCover', () => {
  test('shows the offer copy from the response', async () => {
    await renderOffer();
    expect(screen.getByText('Travel protection Offer')).toBeOnTheScreen();
    expect(screen.getByText('Choose your level of protection')).toBeOnTheScreen();
    expect(screen.getByText('★ 40,000 travellers choose XCover to protect their trip each week')).toBeOnTheScreen();
    expect(screen.getByText('Travel Comprehensive')).toBeOnTheScreen();
    expect(screen.getByText('Travel without protection')).toBeOnTheScreen();
  });

  test('shows the total premium in the market format and says it covers all travellers', async () => {
    await renderOffer();
    expect(screen.getByText('€ 162,22')).toBeOnTheScreen();
    expect(screen.getByText('total · 2 travellers')).toBeOnTheScreen();
  });

  test('renders rich-text benefits, exclusions and disclaimer as plain text', async () => {
    await renderOffer();
    expect(screen.getByText('✓ Up to €1,200,000 for emergency medical expenses.')).toBeOnTheScreen();
    expect(screen.getByText(/^Not covered: The medical benefit excludes pre-existing conditions/)).toBeOnTheScreen();
    expect(screen.getByText(/powered by XCover\.com/)).toBeOnTheScreen();
    expect(screen.queryByText(/<p|data-block-key/)).toBeNull();
  });

  test('shows the product\'s own consent and regulatory text from XCover', async () => {
    await renderOffer();
    expect(screen.getByText(/^By adding protection you confirm you have read and agree to the Policy Terms/)).toBeOnTheScreen();
    expect(screen.getByText(/authorised and regulated by FCA/)).toBeOnTheScreen();
  });

  test('falls back to defaults when the offer has no content', async () => {
    const bare: OfferResponse = { ...liveOffer('NL'), content: undefined };
    await renderOffer({ state: { status: 'ready', offer: bare } });
    expect(screen.getByText('Protect your trip')).toBeOnTheScreen();
    expect(screen.getByText('Option 1')).toBeOnTheScreen();
    expect(screen.getByText('No thanks')).toBeOnTheScreen();
  });

  test('hides the policy link when there is no PDS URL', async () => {
    const offer = liveOffer('NL');
    delete offer.products[0].details.pds_url;
    await renderOffer({ state: { status: 'ready', offer } });
    expect(screen.queryByText('Policy wording (PDS)')).toBeNull();
  });
});

describe('ProtectionOffer: choosing', () => {
  test('selecting the product reports its quote id', async () => {
    const onSelect = jest.fn();
    await renderOffer({ onSelect });
    await userEvent.press(screen.getByText('Travel Comprehensive'));
    expect(onSelect).toHaveBeenCalledWith(liveOffer('NL').products[0].id);
  });

  test('declining reports "declined"', async () => {
    const onSelect = jest.fn();
    await renderOffer({ onSelect });
    await userEvent.press(screen.getByText('Travel without protection'));
    expect(onSelect).toHaveBeenCalledWith('declined');
  });

  test('marks the chosen option as checked', async () => {
    await renderOffer({ selection: liveOffer('NL').products[0].id });
    const [product, decline] = screen.getAllByRole('radio');
    expect(product).toBeChecked();
    expect(decline).not.toBeChecked();
  });

  test('after declining, shows XCover’s warning with the order total filled in', async () => {
    await renderOffer({ selection: 'declined' });
    expect(
      screen.getByText(
        'Are you sure? Without protection, your € 1.298,00 trip purchase is non-refundable unless required by law or specific terms.',
      ),
    ).toBeOnTheScreen();
  });

  test('shows the required message only when asked and nothing is chosen', async () => {
    await renderOffer({ showRequired: true });
    expect(screen.getByText('Please complete this selection to continue')).toBeOnTheScreen();

    await renderOffer({ showRequired: true, selection: 'declined' });
    expect(screen.queryByText('Please complete this selection to continue')).toBeNull();
  });

  test('uses a default required message when XCover sends none', async () => {
    const offer = liveOffer('NL');
    delete offer.content!.required_message;
    await renderOffer({ state: { status: 'ready', offer }, showRequired: true });
    expect(screen.getByText('Please choose whether to add protection before paying.')).toBeOnTheScreen();
  });

  test('the policy link opens the PDS without also selecting the product', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const onSelect = jest.fn();
    const stopPropagation = jest.fn();
    await renderOffer({ onSelect });
    await fireEvent.press(screen.getByText('Policy wording (PDS)'), { stopPropagation });
    expect(openURL).toHaveBeenCalledWith(liveOffer('NL').products[0].details.pds_url);
    expect(stopPropagation).toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
  });
});
