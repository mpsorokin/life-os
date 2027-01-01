import { useState } from 'react';
import type { Accent } from '@/app/accent.ts';
import AccentPicker from '@/app/AccentPicker.tsx';
import type { Look } from '@/app/look.ts';
import { isSame } from '@/shared/lib/index.ts';
import { Check, Icon, Segment } from '@/shared/ui/index.ts';
import { DEFAULT_APPEARANCE, type SectionProps } from './draft.ts';
import LookPreview from './LookPreview.tsx';

const THEMES = [
  ['light', 'Light'],
  ['dark', 'Dark'],
  ['auto', 'System'],
] as const;
const DENSITIES = [
  ['compact', 'Compact'],
  ['comfortable', 'Comfortable'],
  ['spacious', 'Spacious'],
] as const;
const SIZES = [
  ['normal', 'Normal'],
  ['large', 'Large'],
  ['largest', 'Largest'],
] as const;
const CORNERS = [
  ['round', 'Round'],
  ['soft', 'Soft'],
  ['sharp', 'Sharp'],
] as const;

export default function AppearanceSection({ draft, patch }: SectionProps) {
  const { theme, accent, look } = draft;
  const [peek, setPeek] = useState<Accent | null>(null);
  const change = (part: Partial<Look>) => patch({ look: { ...look, ...part } });
  const isDefault = isSame({ theme, accent, look }, DEFAULT_APPEARANCE);
  return (
    <>
      <LookPreview theme={theme} accent={peek ?? accent} look={look} />
      <div className="preference-group">
        <fieldset>
          <legend>Theme</legend>
          <Segment
            options={THEMES}
            value={theme}
            onChange={(next) => patch({ theme: next })}
          />
        </fieldset>
        <fieldset>
          <legend>Colours</legend>
          <AccentPicker
            value={accent}
            onChange={(next) => patch({ accent: next })}
            onPeek={setPeek}
          />
        </fieldset>
      </div>
      <div className="preference-group">
        <h4>Layout</h4>
        <fieldset>
          <legend>Space between things</legend>
          <Segment
            options={DENSITIES}
            value={look.density}
            onChange={(density) => change({ density })}
          />
        </fieldset>
        <div className="form-pair">
          <fieldset>
            <legend>Text size</legend>
            <Segment
              options={SIZES}
              value={look.text}
              onChange={(text) => change({ text })}
            />
          </fieldset>
          <fieldset>
            <legend>Corners</legend>
            <Segment
              options={CORNERS}
              value={look.corners}
              onChange={(corners) => change({ corners })}
            />
          </fieldset>
        </div>
        <div className="settings-checks">
          <Check
            checked={look.handwriting}
            onChange={(handwriting) => change({ handwriting })}
          >
            Handwritten notes
          </Check>
          <Check
            checked={look.plainDays}
            onChange={(plainDays) => change({ plainDays })}
          >
            Days of the week in one colour
          </Check>
          <Check
            checked={look.lessMotion}
            onChange={(lessMotion) => change({ lessMotion })}
          >
            Less motion, even if the system allows it
          </Check>
        </div>
        <button
          type="button"
          className="add"
          disabled={isDefault}
          onClick={() => patch(DEFAULT_APPEARANCE)}
        >
          <Icon name="rotate-ccw" />
          Reset the appearance
        </button>
      </div>
    </>
  );
}
