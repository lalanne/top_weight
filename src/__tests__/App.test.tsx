import { render, screen } from '@testing-library/react-native';

import App from '../../App';

// Scaffold smoke test: the app root mounts. Spec 001 replaces this
// placeholder with the signed-out / signed-in split, spec 002 with tabs.
describe('App', () => {
  it('renders the placeholder root', async () => {
    await render(<App />);
    expect(screen.getByTestId('app-root')).toBeTruthy();
    expect(screen.getByText('Top Weight')).toBeTruthy();
  });
});
