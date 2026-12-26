import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable } from 'react-native';

import { EmptyState } from '../components/EmptyState';
import { Screen } from '../components/Screen';
import { colors, sizes, spacing } from '../theme/tokens';
import { AccountScreen } from './AccountScreen';

// Placeholder until its spec is implemented (see specs/README.md). The
// account button moves into the profile header with spec 004.
export function RecordScreen() {
  const [accountOpen, setAccountOpen] = useState(false);
  return (
    <Screen
      title="Record"
      testID="record-screen"
      headerRight={
        <Pressable
          onPress={() => setAccountOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Account"
          hitSlop={spacing.sm}
          testID="account-button"
        >
          <MaterialCommunityIcons name="account-circle" size={sizes.iconMd} color={colors.accent} />
        </Pressable>
      }
    >
      <EmptyState
        icon="plus-circle"
        title="Nothing to record yet"
        message="Profiles and exercises arrive with spec 003, the record form with spec 004."
      />
      <Modal
        visible={accountOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setAccountOpen(false)}
      >
        <AccountScreen onClose={() => setAccountOpen(false)} />
      </Modal>
    </Screen>
  );
}
