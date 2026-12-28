// Spec 001, criteria 7, 8 and 11 at the screen level.
import { fireEvent, render, screen } from '@testing-library/react-native';

import { makeFakeAuth } from '../../auth/__tests__/helpers/fakeAuth';
import { AccountScreen } from '../AccountScreen';

let mockAuth: ReturnType<typeof makeFakeAuth>;
jest.mock('../../auth/store', () => ({
  get useAuthStore() {
    return mockAuth.useAuthStore;
  },
}));

const NOW = 1_800_000_000_000;

async function renderSignedIn(lastSignInAt = NOW) {
  mockAuth = makeFakeAuth();
  mockAuth.emit({ uid: 'u1', email: 'ana@example.com', lastSignInAt });
  const onClose = jest.fn();
  await render(<AccountScreen onClose={onClose} />);
  return onClose;
}

describe('AccountScreen', () => {
  it('shows the signed-in email', async () => {
    await renderSignedIn();
    expect(screen.getByText('ana@example.com')).toBeTruthy();
  });

  it('shows the version stamp (spec 009, criterion 6)', async () => {
    await renderSignedIn();
    // Jest has no native build or expo config; the label's format is
    // covered in VersionStamp.test.tsx.
    expect(screen.getByTestId('version-stamp')).toHaveTextContent(/^v\d+\.\d+\.\d+/);
  });

  it('signs out (criterion 7)', async () => {
    await renderSignedIn();
    await fireEvent.press(screen.getByTestId('sign-out-button'));
    expect(mockAuth.providers.session.signOut).toHaveBeenCalled();
  });

  it('asks for confirmation before deleting, and can cancel', async () => {
    await renderSignedIn();
    await fireEvent.press(screen.getByTestId('delete-account-button'));
    expect(mockAuth.providers.account.deleteUserData).not.toHaveBeenCalled();
    expect(screen.getByTestId('delete-confirm')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('delete-cancel'));
    expect(screen.queryByTestId('delete-confirm')).toBeNull();
  });

  it('deletes the account once confirmed (criterion 8)', async () => {
    await renderSignedIn();
    await fireEvent.press(screen.getByTestId('delete-account-button'));
    await fireEvent.press(screen.getByTestId('delete-confirm-button'));
    expect(mockAuth.providers.account.deleteUserData).toHaveBeenCalledWith('u1');
    expect(mockAuth.providers.account.deleteUserFiles).toHaveBeenCalledWith('u1');
    expect(mockAuth.providers.session.deleteCurrentUser).toHaveBeenCalled();
  });

  it('explains a stale sign-in without deleting anything (criterion 11)', async () => {
    await renderSignedIn(NOW - 10 * 60_000);
    await fireEvent.press(screen.getByTestId('delete-account-button'));
    await fireEvent.press(screen.getByTestId('delete-confirm-button'));
    expect(mockAuth.providers.account.deleteUserData).not.toHaveBeenCalled();
    expect(mockAuth.providers.session.signOut).toHaveBeenCalled();
  });

  it('closes', async () => {
    const onClose = await renderSignedIn();
    await fireEvent.press(screen.getByTestId('account-close'));
    expect(onClose).toHaveBeenCalled();
  });
});
