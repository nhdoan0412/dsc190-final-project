import { validateApplications, type Application, explainError } from './model';
export const STORAGE_KEY = 'careertrack.v1';
export const MAX_BYTES = 5 * 1024 * 1024;
export function toJSON(applications: Application[]): string {
  return JSON.stringify({ version: 1, applications }, null, 2);
}
export function fromJSON(text: string): Application[] {
  if (new Blob([text]).size > MAX_BYTES) throw new Error('Files must be smaller than 5 MB.');
  const parsed = JSON.parse(text);
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.applications))
    throw new Error('Expected a CareerTrack backup with version 1 and an applications array.');
  return validateApplications(parsed.applications);
}
export function load(storage: Pick<Storage, 'getItem'>) {
  try {
    const text = storage.getItem(STORAGE_KEY);
    return { applications: text ? fromJSON(text) : [], error: '', raw: text };
  } catch (error) {
    return {
      applications: [] as Application[],
      error: `Stored data could not be loaded. It has not been overwritten. ${explainError(error)}`,
      raw: null,
    };
  }
}
export function save(storage: Pick<Storage, 'setItem'>, applications: Application[]): string {
  validateApplications(applications);
  const text = toJSON(applications);
  if (new Blob([text]).size > MAX_BYTES)
    throw new Error('Storage is full. Export a backup and remove old records.');
  try {
    storage.setItem(STORAGE_KEY, text);
  } catch {
    throw new Error(
      'Could not save in this browser. No changes were applied. Check storage permissions or free space.',
    );
  }
  return text;
}
