export interface Viewpoint {
  id: string;
  label: string;
  place: string;
  lat: number;
  lon: number;
}

export const VIEWPOINTS: readonly Viewpoint[] = [
  { id: 'norway', label: 'Aurora over Norway', place: 'Norway', lat: 62, lon: 8 },
  { id: 'pacific', label: 'Sunrise over the Pacific', place: 'The Pacific', lat: 5, lon: -150 },
  { id: 'himalaya', label: 'The Himalaya at noon', place: 'The Himalaya', lat: 28, lon: 86 },
  { id: 'nile', label: 'The Nile at night', place: 'The Nile', lat: 26, lon: 32 },
];

export const DEFAULT_VIEW = { lat: 20, lon: -30 };
