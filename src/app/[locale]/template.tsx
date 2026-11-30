'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

// Preserve first-paint content and match server/client HTML. Only the route
// content animates; persistent navigation and authorization remain unchanged.
export default function RouteTemplate({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const animate = mounted && reduced === false;
  return <motion.div initial={false}
    animate={animate ? { opacity: [.90,1], y: [4,0] } : { opacity: 1, y: 0 }}
    transition={{ duration: animate ? .18 : 0, ease: 'easeOut' }}
    className="min-w-0" data-atlas-route-motion={animate?'enabled':'static'}>{children}</motion.div>;
}
