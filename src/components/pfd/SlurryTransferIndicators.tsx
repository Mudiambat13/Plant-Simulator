import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface SlurryPumpSvgProps {
  cx: number;
  cy: number;
  label?: string;
  running: boolean;
  speedPct?: number;
  simRunning?: boolean;
  scale?: number;
  showLabel?: boolean;
  onToggle?: (e: React.MouseEvent<SVGGElement>) => void;
  ariaLabel?: string;
}

/**
 * Animated SVG Centrifugal Slurry Transfer Pump Indicator.
 * Shows spinning 3-blade impeller & emerald pulse when running (open),
 * or locked rose casing & static cross-bar when stopped (closed).
 */
export const SlurryPumpSvg: React.FC<SlurryPumpSvgProps> = ({
  cx,
  cy,
  label,
  running,
  speedPct = 70,
  simRunning = true,
  scale = 1,
  showLabel = true,
  onToggle,
  ariaLabel,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isSpinning = running && simRunning && !prefersReducedMotion;
  const spinDuration = Math.max(0.45, 2.2 - (Math.min(100, Math.max(10, speedPct)) / 100) * 1.45);

  return (
    <g
      transform={`translate(${cx}, ${cy}) scale(${scale})`}
      onClick={onToggle}
      role={onToggle ? 'button' : undefined}
      tabIndex={onToggle ? 0 : undefined}
      aria-label={ariaLabel}
      onKeyDown={
        onToggle
          ? e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggle(e as unknown as React.MouseEvent<SVGGElement>);
              }
            }
          : undefined
      }
      className={onToggle ? 'cursor-pointer group focus:outline-none' : undefined}
    >
      {/* Subtle hit target */}
      {onToggle && <circle cx="0" cy="0" r="17" fill="transparent" />}

      {/* Active pulsing aura when running */}
      {isSpinning && (
        <motion.circle
          cx="0"
          cy="0"
          r="13.5"
          fill="none"
          stroke="#10b981"
          strokeWidth="1.2"
          initial={{ scale: 0.92, opacity: 0.55 }}
          animate={{ scale: [0.92, 1.24, 0.92], opacity: [0.55, 0, 0.55] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* Closed / Stopped warning pulse */}
      {!running && !prefersReducedMotion && (
        <motion.circle
          cx="0"
          cy="0"
          r="13.5"
          fill="none"
          stroke="#ef4444"
          strokeWidth="1.2"
          initial={{ opacity: 0.25 }}
          animate={{ opacity: [0.25, 0.85, 0.25] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* Tangential discharge nozzle */}
      <rect
        x="4"
        y="-12"
        width="9"
        height="5"
        rx="1"
        fill={running ? '#064e3b' : '#450a0a'}
        stroke={running ? '#10b981' : '#ef4444'}
        strokeWidth="1.2"
      />

      {/* Volute pump casing */}
      <circle
        cx="0"
        cy="0"
        r="11"
        fill={running ? '#052e22' : '#450a0a'}
        stroke={running ? '#10b981' : '#ef4444'}
        strokeWidth="1.8"
        className={onToggle ? 'group-hover:stroke-amber-300 transition-colors' : undefined}
      />

      {/* Rotating 3-blade centrifugal impeller centered at (0,0) */}
      <motion.g
        style={{ transformOrigin: '0px 0px' }}
        animate={isSpinning ? { rotate: 360 } : { rotate: 0 }}
        transition={
          isSpinning
            ? { duration: spinDuration, repeat: Infinity, ease: 'linear' }
            : { duration: 0.25 }
        }
      >
        {[0, 120, 240].map(angle => (
          <path
            key={angle}
            d="M 0 0 Q 4 -3 7.2 -1.2 L 6.4 2.1 Q 3 1.2 0 0 Z"
            fill={running ? '#34d399' : '#f87171'}
            transform={`rotate(${angle})`}
          />
        ))}
        <circle cx="0" cy="0" r="2.6" fill={running ? '#a7f3d0' : '#fecaca'} />
      </motion.g>

      {/* Non-hue closed lock slash when stopped */}
      {!running && (
        <line
          x1="-7"
          y1="-7"
          x2="7"
          y2="7"
          stroke="#fecaca"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}

      {/* Compact tag + state glyph */}
      {showLabel && label && (
        <g transform="translate(0, 21)">
          <rect
            x="-17"
            y="-7"
            width="34"
            height="11"
            rx="2"
            fill="#070B14"
            fillOpacity="0.92"
            stroke={running ? '#10b981' : '#ef4444'}
            strokeWidth="0.8"
          />
          <text
            x="0"
            y="1"
            fill={running ? '#6ee7b7' : '#fda4af'}
            fontSize="6.6"
            fontWeight="bold"
            fontFamily="monospace"
            textAnchor="middle"
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
};

export interface SlurryValveSvgProps {
  cx: number;
  cy: number;
  tag?: string;
  open: boolean;
  blockedAlert?: boolean;
  simRunning?: boolean;
  orientation?: 'horizontal' | 'vertical';
  tagPlacement?: 'bottom' | 'top' | 'right';
  scale?: number;
  showTag?: boolean;
  onToggle?: (e: React.MouseEvent<SVGGElement>) => void;
  ariaLabel?: string;
}

/**
 * Animated SVG Isolation / Pinch Valve Indicator (XV-01..XV-07).
 * - OPEN: Raised pneumatic actuator stem, emerald bowtie leaves, glowing flow bore + animated particle.
 * - CLOSED: Dropped actuator stem, crimson bowtie leaves, animated gate barrier closing pipe + lock glyph.
 */
export const SlurryValveSvg: React.FC<SlurryValveSvgProps> = ({
  cx,
  cy,
  tag,
  open,
  blockedAlert = false,
  simRunning = true,
  orientation = 'horizontal',
  tagPlacement,
  scale = 1,
  showTag = true,
  onToggle,
  ariaLabel,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isFlowing = open && simRunning && !prefersReducedMotion;
  const rotDeg = orientation === 'vertical' ? 90 : 0;
  const resolvedPlacement = tagPlacement ?? (orientation === 'vertical' ? 'right' : 'bottom');
  const tagTransform =
    resolvedPlacement === 'right'
      ? 'translate(22, 0)'
      : resolvedPlacement === 'top'
      ? 'translate(0, -17)'
      : 'translate(0, 17)';

  return (
    <g
      transform={`translate(${cx}, ${cy}) scale(${scale})`}
      onClick={onToggle}
      role={onToggle ? 'button' : undefined}
      tabIndex={onToggle ? 0 : undefined}
      aria-label={ariaLabel}
      onKeyDown={
        onToggle
          ? e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggle(e as unknown as React.MouseEvent<SVGGElement>);
              }
            }
          : undefined
      }
      className={onToggle ? 'cursor-pointer group focus:outline-none' : undefined}
    >
      {/* Generous click area */}
      {onToggle && <circle cx="0" cy="-2" r="18" fill="transparent" />}

      <g transform={`rotate(${rotDeg})`}>
        {/* Closed or Deadhead Alert Pulse */}
        {!open && !prefersReducedMotion && (
          <motion.rect
            x="-13"
            y="-9"
            width="26"
            height="18"
            rx="4"
            fill="none"
            stroke={blockedAlert ? '#f59e0b' : '#ef4444'}
            strokeWidth="1.3"
            initial={{ opacity: 0.25 }}
            animate={{ opacity: [0.25, 0.95, 0.25] }}
            transition={{ duration: blockedAlert ? 0.85 : 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Valve Bowtie Body */}
        <polygon
          points="-10,-6.5 0,0 -10,6.5"
          fill={open ? '#064e3b' : '#450a0a'}
          stroke={open ? '#10b981' : '#ef4444'}
          strokeWidth="1.4"
          strokeLinejoin="round"
          className={onToggle ? 'group-hover:stroke-amber-300 transition-colors' : undefined}
        />
        <polygon
          points="10,-6.5 0,0 10,6.5"
          fill={open ? '#064e3b' : '#450a0a'}
          stroke={open ? '#10b981' : '#ef4444'}
          strokeWidth="1.4"
          strokeLinejoin="round"
          className={onToggle ? 'group-hover:stroke-amber-300 transition-colors' : undefined}
        />

        {/* Animated Open Passage Bore vs Closed Vertical Gate Blade */}
        {open ? (
          <g>
            <line
              x1="-10"
              y1="0"
              x2="10"
              y2="0"
              stroke="#34d399"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            {isFlowing && (
              <motion.circle
                cy="0"
                r="1.9"
                fill="#fde68a"
                initial={{ cx: -8, opacity: 0 }}
                animate={{ cx: [-8, 8], opacity: [0, 1, 0] }}
                transition={{ duration: 0.95, repeat: Infinity, ease: 'linear' }}
              />
            )}
          </g>
        ) : (
          <motion.rect
            x="-1.6"
            y="-8"
            width="3.2"
            height="16"
            rx="1"
            fill="#fca5a5"
            stroke="#7f1d1d"
            strokeWidth="0.6"
            initial={prefersReducedMotion ? false : { scaleY: 0.25, opacity: 0.4 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            style={{ transformOrigin: '0px 0px' }}
          />
        )}

        {/* Animated Pneumatic Actuator Stem & Diaphragm Dome */}
        <motion.g
          initial={false}
          animate={{ y: open ? -2.2 : 1.2 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
        >
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="-10"
            stroke={open ? '#6ee7b7' : '#fca5a5'}
            strokeWidth="1.5"
          />
          <path
            d="M -6.5 -10 A 6.5 5 0 0 1 6.5 -10 Z"
            fill={open ? '#059669' : '#dc2626'}
            stroke={open ? '#a7f3d0' : '#fecaca'}
            strokeWidth="1"
          />
        </motion.g>
      </g>

      {/* Compact Tag + Explicit State Code (● / ✕) */}
      {showTag && tag && (
        <g transform={tagTransform}>
          <rect
            x="-19"
            y="-5.5"
            width="38"
            height="10.5"
            rx="2"
            fill="#070B14"
            fillOpacity="0.94"
            stroke={open ? '#10b981' : '#ef4444'}
            strokeWidth="0.8"
          />
          <text
            x="0"
            y="2.2"
            fill={open ? '#6ee7b7' : '#fca5a5'}
            fontSize="6.4"
            fontWeight="bold"
            fontFamily="monospace"
            textAnchor="middle"
          >
            {tag} {open ? '●' : '✕'}
          </text>
        </g>
      )}
    </g>
  );
};
