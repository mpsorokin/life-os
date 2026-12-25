import { useRef, useState } from 'react';
import Avatar from '@/app/Avatar.tsx';
import type { Profile } from '@/entities/account/index.ts';
import type { Formats } from '@/shared/lib/index.ts';
import { Segment } from '@/shared/ui/index.ts';
import type { SectionProps } from './draft.ts';
import { photoFrom } from './photo.ts';
import ZoneField from './ZoneField.tsx';

const CLOCKS = [
  ['24', '19:00'],
  ['12', '7:00 PM'],
] as const;
const DATES = [
  ['day', '24 December'],
  ['month', 'December 24'],
] as const;
const UNITS = [
  ['kg', 'Kilograms'],
  ['lb', 'Pounds'],
] as const;
const CURRENCIES = [
  ['last', 'As before'],
  ['USD', 'USD'],
  ['EUR', 'EUR'],
] as const;

export default function ProfileSection({ draft, patch }: SectionProps) {
  const { profile, formats } = draft;
  const file = useRef<HTMLInputElement>(null);
  const [broken, setBroken] = useState(false);
  const change = (part: Partial<Profile>) =>
    patch({ profile: { ...profile, ...part } });
  const format = (part: Partial<Formats>) =>
    patch({ formats: { ...formats, ...part } });

  const choose = async (picked: File | undefined) => {
    if (!picked) return;
    try {
      const photo = await photoFrom(picked);
      setBroken(false);
      change({ photo });
    } catch {
      setBroken(true);
    }
  };

  return (
    <>
      <div className="photo">
        <span className="avatar">
          <Avatar profile={profile} />
        </span>
        <button
          type="button"
          className="btn soft"
          onClick={() => file.current?.click()}
        >
          {profile.photo ? 'Replace the picture' : 'Add a picture'}
        </button>
        {profile.photo && (
          <button
            type="button"
            className="add"
            onClick={() => change({ photo: null })}
          >
            Remove
          </button>
        )}
        <input
          ref={file}
          type="file"
          accept="image/*"
          aria-label="Profile picture"
          hidden
          onChange={(event) => {
            void choose(event.target.files?.[0]);
            event.target.value = ''; // the same file can be chosen again
          }}
        />
        {broken && <p role="alert">This file does not open as a picture.</p>}
      </div>
      <div className="form-pair">
        <label>
          Name
          <input
            autoComplete="given-name"
            maxLength={40}
            value={profile.name}
            onChange={(event) => change({ name: event.target.value })}
          />
        </label>
        <label>
          Location
          <input
            maxLength={40}
            value={profile.location}
            onChange={(event) => change({ location: event.target.value })}
          />
        </label>
      </div>
      <label>
        A line for yourself on Today. Empty: how many tasks are left
        <input
          maxLength={60}
          value={profile.message}
          onChange={(event) => change({ message: event.target.value })}
        />
      </label>
      <ZoneField zone={formats.zone} onChange={(zone) => format({ zone })} />
      <div className="form-pair">
        <fieldset>
          <legend>Time</legend>
          <Segment
            options={CLOCKS}
            value={formats.clock}
            onChange={(clock) => format({ clock })}
          />
        </fieldset>
        <fieldset>
          <legend>Date</legend>
          <Segment
            options={DATES}
            value={formats.date}
            onChange={(date) => format({ date })}
          />
        </fieldset>
        <fieldset>
          <legend>Weight</legend>
          <Segment
            options={UNITS}
            value={profile.units}
            onChange={(units) => change({ units })}
          />
        </fieldset>
        <fieldset>
          <legend>Currency of new projects</legend>
          <Segment
            options={CURRENCIES}
            value={profile.currency ?? 'last'}
            onChange={(id) => change({ currency: id === 'last' ? null : id })}
          />
        </fieldset>
      </div>
      <p className="muted">
        Fields where a date or a time is typed look the way your browser shows
        them. Projects and invoices that exist keep their currency.
      </p>
    </>
  );
}
