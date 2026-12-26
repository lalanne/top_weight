// Spec 003, criteria 2, 5 and 6: the exercise manager.
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { makeFakeDataStores } from '../../__tests__/helpers/fakeDataStores';
import { ExerciseManagerScreen } from '../ExerciseManagerScreen';

let mockData: ReturnType<typeof makeFakeDataStores>;
jest.mock('../../exercises/store', () => ({
  get useExercisesStore() {
    return mockData.useExercisesStore;
  },
}));

const flush = () => act(async () => {});

async function open() {
  mockData = makeFakeDataStores();
  await render(<ExerciseManagerScreen onClose={jest.fn()} />);
}

describe('ExerciseManagerScreen', () => {
  it('adds an exercise with its type (criterion 5)', async () => {
    await open();
    expect(screen.getByText('No exercises yet')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('add-exercise'));
    expect(screen.getByTestId('exercise-type-0')).toBeSelected();
    await fireEvent.changeText(screen.getByTestId('exercise-name'), 'Plank');
    await fireEvent.press(screen.getByTestId('exercise-type-3'));
    await fireEvent.press(screen.getByTestId('exercise-save'));
    await flush();
    expect(mockData.firestore.docs.get('users/u1/exercises/id-1')).toMatchObject({
      name: 'Plank',
      type: 'timed',
    });
    expect(screen.getByTestId('exercise-row-id-1')).toHaveTextContent(/Plank.*Timed/);
  });

  it('disables saving for a blank name (criterion 2)', async () => {
    await open();
    await fireEvent.press(screen.getByTestId('add-exercise'));
    await fireEvent.changeText(screen.getByTestId('exercise-name'), ' ');
    expect(screen.getByTestId('exercise-save')).toBeDisabled();
  });

  it('explains what each type records', async () => {
    await open();
    await fireEvent.press(screen.getByTestId('add-exercise'));
    expect(
      screen.getByText(
        'Strength: weight, reps, series. Distance: km + indoor/outdoor. Reps only: repetitions and series. Timed: seconds and series (e.g. dead hangs, planks).',
      ),
    ).toBeTruthy();
  });

  it('changes an exercise’s type', async () => {
    await open();
    await fireEvent.press(screen.getByTestId('add-exercise'));
    await fireEvent.changeText(screen.getByTestId('exercise-name'), 'Run');
    await fireEvent.press(screen.getByTestId('exercise-save'));
    await flush();
    await fireEvent.press(screen.getByTestId('exercise-row-id-1'));
    await fireEvent.press(screen.getByTestId('exercise-type-1'));
    await fireEvent.press(screen.getByTestId('exercise-save'));
    await flush();
    expect(mockData.firestore.docs.get('users/u1/exercises/id-1')?.type).toBe('distance');
  });

  it('names the workout count (singular) before deleting (criterion 6)', async () => {
    await open();
    await fireEvent.press(screen.getByTestId('add-exercise'));
    await fireEvent.changeText(screen.getByTestId('exercise-name'), 'Run');
    await fireEvent.press(screen.getByTestId('exercise-save'));
    await flush();
    mockData.firestore.docs.set('users/u1/workouts/w1', { exerciseId: 'id-1' });
    await fireEvent.press(screen.getByTestId('exercise-row-id-1'));
    await fireEvent.press(screen.getByTestId('exercise-delete'));
    await flush();
    expect(screen.getByTestId('delete-message')).toHaveTextContent(
      'Delete Run? This also deletes 1 workout. It can’t be undone.',
    );
    await fireEvent.press(screen.getByTestId('delete-cancel'));
    expect(mockData.firestore.docs.has('users/u1/exercises/id-1')).toBe(true);
    await fireEvent.press(screen.getByTestId('exercise-delete'));
    await flush();
    await fireEvent.press(screen.getByTestId('delete-confirm-button'));
    await flush();
    expect(mockData.firestore.docs.size).toBe(0);
  });
});
