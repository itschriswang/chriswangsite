import React from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig, MotionGlobalConfig } from 'framer-motion';
import '../styles/global.css';
import './work.css';
import WorkApp from './WorkApp';
import { holdStill } from '../utils/media';

// Still by design: no reveals, counters or drifting backdrops on this page.
holdStill();
MotionGlobalConfig.skipAnimations = true;

// reducedMotion="user": framer-motion drops transform and layout animation
// for visitors who ask the OS for less motion (the tab swap and tile reveals).
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="always">
      <WorkApp />
    </MotionConfig>
  </React.StrictMode>
);
