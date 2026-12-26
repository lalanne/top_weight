import { render, screen } from '@testing-library/react-native';

import App from '../../App';

// Spec 002, criterion 6. Spec 001 puts the sign-in gate in front of this.
describe('App', () => {
  it('shows five tabs in the order Record, History, Tops, Evolution, Compare', async () => {
    await render(<App />);
    const tabs = await screen.findAllByTestId(/^tab-/);
    expect(tabs.map((t) => t.props.testID)).toEqual([
      'tab-record',
      'tab-history',
      'tab-tops',
      'tab-evolution',
      'tab-compare',
    ]);
  });

  it('opens on the Record tab', async () => {
    await render(<App />);
    expect(await screen.findByTestId('record-screen')).toBeTruthy();
  });
});
