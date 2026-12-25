import { toggleTheme, useIsDark } from '@/app/theme.ts';
import { Icon } from '@/shared/ui/index.ts';

export default function ThemeButton() {
  const dark = useIsDark();
  return (
    <button
      type="button"
      className="theme-button"
      aria-pressed={dark}
      onClick={toggleTheme}
    >
      <Icon name="moon" />
      Dark theme
      {dark && <Icon name="check" />}
    </button>
  );
}
