import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { formatCurrency } from '../utils/format';

/**
 * Fade-in + slide-up scroll reveal wrapper for webpage sections and cards.
 */
export function ScrollReveal({ children, className = '', delay = 0, y = 26 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth animated count-up for INR currency KPIs on the dashboard.
 */
export function CountUpCurrency({ value = 0, duration = 950, prefix = '' }) {
  const target = Number(value) || 0;
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let rafId;
    const startTime = performance.now();
    const from = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutQuart
      const eased = 1 - Math.pow(1 - progress, 4);
      setDisplayValue(from + (target - from) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return (
    <span>
      {prefix}
      {formatCurrency(displayValue)}
    </span>
  );
}

/**
 * Smooth typing headline with blinking emerald cursor.
 */
export function TypingHeadline({ text, className = '', speed = 38 }) {
  const [shownCount, setShownCount] = useState(0);

  useEffect(() => {
    setShownCount(0);
    const interval = setInterval(() => {
      setShownCount((prev) => {
        if (prev >= text.length) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);

  return (
    <motion.h1
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {text.slice(0, shownCount)}
      {shownCount < text.length && <span className="typing-cursor" aria-hidden="true" />}
    </motion.h1>
  );
}

/**
 * Interactive button wrapper with smooth hover scale and tap feedback.
 */
export function HoverCard({ children, className = '', delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -6 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
