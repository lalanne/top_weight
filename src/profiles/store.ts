import { firestoreFns } from '../data/firestore';
import { newId } from '../data/newId';
import { createProfileRepository } from './profileRepository';
import { createProfilesStore } from './profilesStore';
import { photoStorage } from './photoStorage';

export const useProfilesStore = createProfilesStore({
  repo: createProfileRepository(firestoreFns),
  photos: photoStorage,
  newId,
});
