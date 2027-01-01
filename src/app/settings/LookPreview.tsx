import type { CSSProperties } from 'react';
import { ACCENTS, type Accent } from '@/app/accent.ts';
import { lookData, type Look } from '@/app/look.ts';
import { useIsSystemDark, type Theme } from '@/app/theme.ts';
import { Icon, ShareBar } from '@/shared/ui/index.ts';

interface Props {
  theme: Theme;
  accent: Accent;
  look: Look;
}

// A small planner in the chosen looks. It has the same data attributes as the
// page, so the styles give it its own colours. For the eyes only.
export default function LookPreview({ theme, accent, look }: Props) {
  const systemDark = useIsSystemDark();
  const dark = theme === 'dark' || (theme === 'auto' && systemDark);
  return (
    <div
      data-theme={dark ? 'dark' : 'light'}
      data-accent={accent}
      {...lookData(look)}
      role="img"
      aria-label={`Preview: ${ACCENTS[accent].name}, ${dark ? 'dark' : 'light'}`}
    >
      <div
        className="look-preview landscape"
        style={{ '--accent': ACCENTS[accent].color } as CSSProperties}
      >
        <div className="look-hero">
          <b>Good morning</b>
          <span className="hand">One at a time.</span>
        </div>
        <div className="look-card">
          <p>
            <i>
              <Icon name="check" />
            </i>
            Plan the day
          </p>
          <ShareBar share={0.62} />
          <span className="look-button">Done</span>
        </div>
      </div>
    </div>
  );
}
