import type { Dispatch, SetStateAction } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '../components/Card';
import { SegmentedControl } from '../components/SegmentedControl';
import { StepperField } from '../components/StepperField';
import type { ExerciseType } from '../exercises/exerciseType';
import { spacing } from '../theme/tokens';
import {
  FIELD_CONFIG,
  FIELDS,
  type NumberField,
  type WorkoutInput,
} from '../workouts/workoutInput';

type Props = {
  type: ExerciseType;
  input: WorkoutInput;
  onChange: Dispatch<SetStateAction<WorkoutInput>>;
};

// Specs 004/005: the type's fields, shared by Record and the edit sheet.
export function WorkoutInputs({ type, input, onChange }: Props) {
  const setField = (field: NumberField) => (value: number) =>
    onChange((current) => ({ ...current, [field]: value }));

  return (
    <Card>
      <View style={styles.fields}>
        {FIELDS[type].map((field) =>
          field === 'isIndoor' ? (
            <SegmentedControl<boolean>
              key={field}
              value={input.isIndoor}
              options={[
                { value: true, label: 'Indoors' },
                { value: false, label: 'Outdoors' },
              ]}
              onChange={(isIndoor) => onChange((c) => ({ ...c, isIndoor }))}
              testID="input-indoor"
            />
          ) : (
            <StepperField
              key={field}
              {...FIELD_CONFIG[field]}
              value={input[field]}
              onChange={setField(field)}
              testID={`input-${field}`}
            />
          ),
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.md },
});
