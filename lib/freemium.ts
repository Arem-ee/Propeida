/** Free-tier limits shared by the server gate and the UI that explains it.
 *
 * This lives outside `lib/actions/*` because Next.js only allows async
 * exports from a "use server" module, and a plain constant cannot be
 * exported from one.
 */
export const FREE_LESSON_COUNT = 5
