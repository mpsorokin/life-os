// Sizes, corners and small touches. The styles read them from data attributes
// of the page (styles/base.css). The theme and the accent are stored apart.
import {
  isBoolean,
  oneOf,
  readFields,
  storedValue,
} from '@/shared/lib/index.ts';

export interface Look {
  density: 'compact' | 'comfortable' | 'spacious';
  text: 'normal' | 'large' | 'largest';
  corners: 'round' | 'soft' | 'sharp';
  handwriting: boolean;
  plainDays: boolean; // the days of the week without their colours
  lessMotion: boolean; // the wish of the system counts even without it
}

export const DEFAULT_LOOK: Look = {
  density: 'comfortable',
  text: 'normal',
  corners: 'round',
  handwriting: true,
  plainDays: false,
  lessMotion: false,
};

export const lookStore = storedValue<Look>('look', (raw) =>
  readFields(raw, DEFAULT_LOOK, {
    density: oneOf('compact', 'comfortable', 'spacious'),
    text: oneOf('normal', 'large', 'largest'),
    corners: oneOf('round', 'soft', 'sharp'),
    handwriting: isBoolean,
    plainDays: isBoolean,
    lessMotion: isBoolean,
  }),
);

export const lookData = (look: Look) => ({
  'data-density': look.density,
  'data-text': look.text,
  'data-corners': look.corners,
  'data-notes': look.handwriting ? 'hand' : 'plain',
  'data-days': look.plainDays ? 'plain' : 'coloured',
  'data-motion': look.lessMotion ? 'less' : 'full',
});
