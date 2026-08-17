/**
 * Host half of the dsh-personalization plugin. The whole feature is
 * browser-local (localStorage metadata + IndexedDB blobs + body-level
 * background application), so the host side carries no behavior; the loader
 * still resolves a package `main` for the row, and a named function plugin is
 * the minimal valid shape.
 */

/** Plugin id (matches the `dsh.bundle.patch` row and the client bundle id). */
export const name = 'dsh-personalization'

/** No host-side behavior; the browser half owns everything. */
export function apply(): void {
  // intentionally empty
}
