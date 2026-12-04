import type { ArtName } from './art';

/** One graded NASA photo per chapter: dusk glint, orbital sunrise, daylit ocean, night with city lights. */
export const PLATES: readonly ArtName[] = [
  'sunglint',
  'sunrise-limb',
  'ocean-clouds',
  'city-lights',
];

/** Journey chapter copy. Pure data: read by the section and by tests. */
export const JOURNEY = {
  label: 'THE JOURNEY',
  title: 'The journey, from the pad to the sea',
  chapters: [
    { id: 'launch', word: 'Launch.', body: 'Eight and a half minutes. Then silence.' },
    {
      id: 'orbit',
      word: 'Orbit.',
      body: 'Sixteen sunrises a day. You will stop counting by Tuesday.',
    },
    { id: 'station', word: 'Station.', body: 'Twelve guests. Nine crew. One very large window.' },
    {
      id: 'return',
      word: 'Return.',
      body: 'Splashdown off Baja. Everything looks different after.',
    },
  ],
} as const;
