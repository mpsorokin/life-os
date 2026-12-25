import { toggleTheme, useIsDark } from '@/app/theme.ts';
import { Icon } from '@/shared/ui/index.ts';

export default function ThemeButton() {
  const dark = useIsDark();
  return (
    <button
      type="button"
      className="theme-button"
      aria-label="Dark theme"
      aria-pressed={dark}
      title={dark ? 'Switch to the light theme' : 'Switch to the dark theme'}
      onClick={toggleTheme}
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  );
}
