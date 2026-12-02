import React from 'react';
import { createRoot } from 'react-dom/client';
import '../../styles/global.css';
import '../footprint.css';
import MethodApp from './MethodApp';
import { MotionGlobalConfig } from 'framer-motion';
import { holdStill } from '../../utils/media';

// Still by design, like the profile and work pages.
holdStill();
MotionGlobalConfig.skipAnimations = true;

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MethodApp />
  </React.StrictMode>
);
