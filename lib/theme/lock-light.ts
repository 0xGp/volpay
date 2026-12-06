/** Storage key older builds used for a light/dark choice. */
export const THEME_STORAGE_KEY = "volpay-theme";

/**
 * Forces light mode.
 * Inputs: the document root (classList) and a storage that can drop the old key.
 * Output: none. Removes the `dark` class and any saved theme so dark mode cannot return.
 */
export function lockLightTheme(
  root: { classList: { remove: (token: string) => void } },
  storage: { removeItem: (key: string) => void },
): void {
  root.classList.remove("dark");
  storage.removeItem(THEME_STORAGE_KEY);
}
