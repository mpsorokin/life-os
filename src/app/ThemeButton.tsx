import { toggleTheme, useIsDark } from '@/app/theme.ts';
import { Icon } from '@/shared/ui/index.ts';

export default function ThemeButton() {
  const dark = useIsDark();
  return (
    <button
      type="button"
      className="theme-button"
      aria-label="Тёмная тема"
      aria-pressed={dark}
      title={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      onClick={toggleTheme}
    >
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  );
}
