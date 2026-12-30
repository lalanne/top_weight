// Spec 003's table: the Swift app's SF Symbol → stored avatar key. Used to
// carry old profiles over (spec 008's script and spec 012's import).
export const SF_SYMBOL_TO_AVATAR: Record<string, string> = {
  'person.fill': 'person',
  'person.circle.fill': 'personCircle',
  'figure.run': 'run',
  'figure.strengthtraining.traditional': 'strength',
  'dumbbell.fill': 'dumbbell',
  'heart.fill': 'heart',
  'star.fill': 'star',
  'bolt.fill': 'bolt',
  'flame.fill': 'flame',
  'trophy.fill': 'trophy',
};

/** Unknown or missing symbols give null (initials). */
export function avatarFromSymbol(symbol: string | null | undefined): string | null {
  return (symbol && SF_SYMBOL_TO_AVATAR[symbol]) || null;
}
