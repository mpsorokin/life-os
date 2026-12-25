import {
  clockOf,
  deviceZone,
  momentAt,
  timeLabel,
  toDay,
  useNow,
} from '@/shared/lib/index.ts';

const ZONES = Intl.supportedValuesOf('timeZone');
const nameOf = (zone: string) => zone.replaceAll('_', ' ');
const EXAMPLE = '19:00';

interface Props {
  zone: string | null;
  onChange: (zone: string | null) => void;
}

// Tasks keep the time they were written with, so another zone moves the moment
// they stand for. The example shows it before saving.
export default function ZoneField({ zone, onChange }: Props) {
  const now = useNow();
  const device = deviceZone();
  const moment = momentAt(toDay(now, zone), 19 * 60, zone);
  const time = (value: string) => timeLabel(value);
  return (
    <label>
      Time zone
      <select
        value={zone ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
      >
        <option value="">As on this device: {nameOf(device)}</option>
        {[...new Set([...ZONES, ...(zone ? [zone] : [])])].map((id) => (
          <option key={id} value={id}>
            {nameOf(id)}
          </option>
        ))}
      </select>
      <span className="settings-example">
        It is {time(clockOf(now, zone))} there.{' '}
        {zone &&
          `A meeting at ${time(EXAMPLE)} is at ${time(clockOf(moment, null))} by the clock of this device. `}
        Entries already made keep their dates.
      </span>
    </label>
  );
}
