import React from 'react';
import { motion } from 'framer-motion';

/**
 * Lightweight GPU-accelerated enter transition for top-level routes.
 * Avoids blocking exit animations that cause blank white flashes between pages.
 */
export const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <motion.div
      initial={{ opacity: 0.92, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-screen flex flex-col"
    >
      {children}
    </motion.div>
  );
};
