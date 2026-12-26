import { Button } from './Button';

type Props = { onPress: () => void; testID?: string };

export function AppleSignInButton({ onPress, testID }: Props) {
  return (
    <Button title="Continue with Apple" variant="secondary" onPress={onPress} testID={testID} />
  );
}
