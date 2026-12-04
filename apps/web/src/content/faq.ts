export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ: readonly FaqItem[] = [
  {
    q: 'Do I need to be an astronaut?',
    a: 'No. You need to be in good health. Our flight surgeons screen every guest, and three weeks of preparation cover the rest.',
  },
  { q: 'How old do I have to be?', a: 'Between 18 and 75 on launch day.' },
  {
    q: 'Where do flights launch from?',
    a: 'Our spaceport in Baja California. You return by splashdown off the same coast.',
  },
  {
    q: 'What does preparation involve?',
    a: 'Three weeks at our training campus: centrifuge, water survival, station systems and a lot of rest.',
  },
  {
    q: 'Will I feel sick?',
    a: 'Many guests do for the first day. It passes, and the crew has seen it all before.',
  },
  {
    q: 'Can I bring someone?',
    a: 'Meridian and Zenith suites take two guests. Each guest is screened separately.',
  },
  {
    q: 'What happens if a launch is delayed?',
    a: 'Weather and safety come first. Delays move your mission to the next window at no cost.',
  },
  {
    q: 'Is my reservation binding?',
    a: 'No. Reserving holds your seat. A specialist contacts you about screening and payment, and nothing is charged online.',
  },
];
