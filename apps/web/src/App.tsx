import { useState } from 'react';
import { RouterProvider } from 'react-router';
import { MotionProvider } from './lib/motion-context';
import { SmoothScrollProvider } from './lib/smooth-scroll';
import { createRouter } from './app/router';

export function App() {
  // Created once per mount (not at module scope) so tests can mount isolated apps.
  const [router] = useState(createRouter);
  return (
    <MotionProvider>
      <SmoothScrollProvider>
        <RouterProvider router={router} />
      </SmoothScrollProvider>
    </MotionProvider>
  );
}
