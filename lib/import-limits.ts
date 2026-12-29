// Limits for collection imports, shared by the server actions and the upload form.
// (Kept out of lib/actions/import.ts: a "use server" file may only export async functions.)
export const MAX_IMPORT_ROWS = 2000;
export const MAX_IMPORT_BYTES = 800_000;
