import type { CabinCode } from '@veyra/shared';
import type { StepNumber } from './draftStorage';
import type { SubmitOutcome } from './submit';

/** What the success screen shows. `totalMinor` is absent when it comes from a 422 summary. */
export interface SuccessData {
  reference: string;
  departureCode: string;
  launchDate: string;
  cabin: CabinCode;
  guests: number;
  totalMinor?: number | undefined;
}

export type Phase =
  | { kind: 'editing' }
  | { kind: 'submitting' }
  | { kind: 'panel'; outcome: SubmitOutcome }
  | { kind: 'success'; data: SuccessData };

export interface ReserveState {
  step: StepNumber;
  /** 1 forward, -1 back: drives the direction-aware step transition. */
  dir: 1 | -1;
  phase: Phase;
}

export type ReserveAction =
  | { type: 'goto'; step: StepNumber }
  | { type: 'submitStart' }
  | { type: 'panel'; outcome: SubmitOutcome }
  | { type: 'dismiss' }
  | { type: 'success'; data: SuccessData };

export const initialState = (step: StepNumber = 1): ReserveState => ({
  step,
  dir: 1,
  phase: { kind: 'editing' },
});

export function reserveReducer(state: ReserveState, action: ReserveAction): ReserveState {
  switch (action.type) {
    case 'goto':
      return {
        step: action.step,
        dir: action.step >= state.step ? 1 : -1,
        phase: { kind: 'editing' },
      };
    case 'submitStart':
      return { ...state, phase: { kind: 'submitting' } };
    case 'panel':
      return { ...state, phase: { kind: 'panel', outcome: action.outcome } };
    case 'dismiss':
      return { ...state, phase: { kind: 'editing' } };
    case 'success':
      return { ...state, phase: { kind: 'success', data: action.data } };
  }
}
