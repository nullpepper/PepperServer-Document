// The same choices apply to the generated HTML, first paint and later navigation.
export function themeMode(value) {
  return value === 'light' || value === 'dark' ? value : 'auto';
}

export function animationMode(value) {
  return value === 'off' || value === 'system' ? value : 'on';
}

export function resolveTheme(mode, preference, systemDark) {
  const choice = themeMode(mode) === 'auto' ? themeMode(preference) : mode;
  return choice === 'auto' ? (systemDark ? 'dark' : 'light') : choice;
}
