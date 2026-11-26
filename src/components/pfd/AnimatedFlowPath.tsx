import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface AnimatedFlowPathProps {
  d: string;
  stroke: string;
  strokeWidth?: number;
  casingColor?: string;
  casingWidth?: number;
  casingOpacity?: number;
  dashArray?: string;
  dashCycle?: number;
  duration?: number;
  active?: boolean;
  reverse?: boolean;
  markerEnd?: string;
  markerStart?: string;
  opacity?: number;
  className?: string;
}

/**
 * Reusable Framer Motion animated SVG process flow line.
 * Renders an optional subtle solid pipe casing underneath a smooth,
 * constant-velocity dashed stream representing directional phase movement.
 */
export const AnimatedFlowPath: React.FC<AnimatedFlowPathProps> = ({
  d,
  stroke,
  strokeWidth = 2.6,
  casingColor,
  casingWidth,
  casingOpacity = 0.35,
  dashArray = '10 6',
  dashCycle = 16,
  duration = 1.1,
  active = true,
  reverse = false,
  markerEnd,
  markerStart,
  opacity = 1,
  className,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = active && !prefersReducedMotion;

  return (
    <g className={className} opacity={opacity}>
      {casingColor && (
        <path
          d={d}
          fill="none"
          stroke={casingColor}
          strokeWidth={casingWidth ?? strokeWidth + 2}
          strokeOpacity={casingOpacity}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <motion.path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashArray}
        markerEnd={markerEnd}
        markerStart={markerStart}
        initial={{ strokeDashoffset: 0 }}
        animate={
          shouldAnimate
            ? { strokeDashoffset: reverse ? [0, dashCycle] : [dashCycle, 0] }
            : { strokeDashoffset: 0 }
        }
        transition={
          shouldAnimate
            ? {
                duration,
                repeat: Infinity,
                ease: 'linear',
              }
            : { duration: 0.2 }
        }
      />
    </g>
  );
};
