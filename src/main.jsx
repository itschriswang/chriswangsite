import React from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig, MotionGlobalConfig } from 'framer-motion';
import './styles/global.css';
import App from './App';
import { holdStill } from './utils/media';

// Still by design: no reveals, counters or drifting backdrops on this page.
holdStill();
MotionGlobalConfig.skipAnimations = true;

// reducedMotion="user": under the OS reduce-motion setting framer-motion drops
// every transform and layout animation in the tree (opacity still fades), so no
// component has to remember to opt out on its own.
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="always">
      <App />
    </MotionConfig>
  </React.StrictMode>
);
