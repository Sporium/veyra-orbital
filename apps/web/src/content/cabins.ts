import { CABINS, type CabinCode } from '@veyra/shared/catalog';
import { formatCreditsCompact } from '@veyra/shared/money';
import type { ArtName } from './art';

export type WindowShape = 'porthole' | 'wall' | 'dome';

export interface CabinView {
  code: CabinCode;
  name: string;
  area: string;
  window: string;
  line: string;
  shape: WindowShape;
  art: ArtName;
  from: string;
  guests: string;
  href: string;
}

const COPY: Record<CabinCode, Pick<CabinView, 'area' | 'window' | 'line' | 'shape' | 'art'>> = {
  horizon: {
    area: '9 m²',
    window: '60 cm porthole',
    line: 'Fall asleep over the Pacific.',
    shape: 'porthole',
    art: 'window-porthole',
  },
  meridian: {
    area: '16 m²',
    window: 'Wall-height window',
    line: 'Room for two, and for the view.',
    shape: 'wall',
    art: 'window-wall',
  },
  zenith: {
    area: '24 m²',
    window: '180° window dome',
    line: 'The whole planet, framed.',
    shape: 'dome',
    art: 'window-dome',
  },
};

export const CABIN_VIEWS: readonly CabinView[] = (['horizon', 'meridian', 'zenith'] as const).map(
  (code) => ({
    code,
    name: CABINS[code].name,
    ...COPY[code],
    from: formatCreditsCompact(CABINS[code].pricePerCabinMinor),
    guests: CABINS[code].capacityGuests === 1 ? '1 guest' : '1 to 2 guests',
    href: `/reserve?cabin=${code}`,
  }),
);
