import { render, screen } from '@testing-library/react-native';

import { VersionStamp } from '../VersionStamp';

const mockConstants: { expoConfig: { version: string } | null; nativeBuildVersion: string | null } =
  { expoConfig: { version: '1.1.0' }, nativeBuildVersion: '3' };

jest.mock('expo-constants', () => ({
  __esModule: true,
  get default() {
    return mockConstants;
  },
}));

// Spec 009, criterion 6: which build a phone is running.
describe('VersionStamp', () => {
  it('shows the app version and native build number', async () => {
    mockConstants.nativeBuildVersion = '3';
    await render(<VersionStamp />);
    expect(screen.getByText('v1.1.0 (3)')).toBeTruthy();
  });

  it('shows only the version where there is no native build (web)', async () => {
    mockConstants.nativeBuildVersion = null;
    await render(<VersionStamp />);
    expect(screen.getByText('v1.1.0')).toBeTruthy();
  });
});
