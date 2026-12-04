import type { ArtName } from './art';

export interface ExperienceRow {
  id: string;
  title: string;
  line: string;
  art: ArtName;
}

export const EXPERIENCE_ROWS: readonly ExperienceRow[] = [
  {
    id: 'dinner',
    title: 'Dinner in the Cupola',
    line: 'A tasting menu at 28,000 km/h.',
    art: 'sunrise-limb',
  },
  {
    id: 'earth-hours',
    title: 'Earth Hours',
    line: 'A guided photography session with a crew astronaut.',
    art: 'ocean-clouds',
  },
  {
    id: 'weightless',
    title: 'Weightless Practice',
    line: 'Morning movement with no floor.',
    art: 'earth-limb',
  },
  {
    id: 'night-pass',
    title: 'The Night Pass',
    line: 'Stargazing with the cabin lights off over the dark side.',
    art: 'aurora',
  },
  {
    id: 'letters',
    title: 'Letters Home',
    line: 'A handwritten letter posted from orbit, delivered on your return.',
    art: 'city-lights',
  },
  {
    id: 'spacewalk',
    title: 'Tethered Spacewalk',
    line: 'Zenith only. Forty minutes outside, after training.',
    art: 'sky-stars',
  },
];
