"use client";

import {
  useCallback,
  useRef,
  type CSSProperties,
  type ReactNode,
  type RefCallback,
  type RefObject,
} from "react";
import { useMagnetic } from "@/hooks/useMagnetic";
import "./magnetic.css";

export interface MagneticZonePadding {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface MagneticBind {
  buttonRef: RefCallback<HTMLElement>;
  innerRef: RefCallback<HTMLElement>;
}

export interface MagneticProps {
  children: ReactNode | ((bind: MagneticBind) => ReactNode);
  zonePadding?: MagneticZonePadding;
  paddingX?: number;
  maxX?: number;
  maxY?: number;
  strength?: number;
  innerFactor?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const DEFAULT_ZONE_PADDING = 20;

function useCommitRef(): [
  RefObject<HTMLElement | null>,
  RefCallback<HTMLElement>,
] {
  const ref = useRef<HTMLElement | null>(null);
  const setRef = useCallback<RefCallback<HTMLElement>>((node) => {
    ref.current = node;
  }, []);
  return [ref, setRef];
}

/**
 * Stationary magnetic hit-zone wrapper with compensated padding/negative-margin
 * so adjacent layout stays invariant while its target shifts by 1x and inner content by 0.5x.
 */
export function Magnetic({
  children,
  zonePadding,
  paddingX = 12,
  maxX,
  maxY = 8,
  strength = 0.35,
  innerFactor = 0.5,
  disabled = false,
  className,
  style,
}: MagneticProps) {
  const zoneRef = useRef<HTMLSpanElement | null>(null);
  const [buttonRef, setButtonRef] = useCommitRef();
  const [innerRef, setInnerRef] = useCommitRef();

  useMagnetic({
    zoneRef,
    buttonRef,
    innerRef,
    paddingX,
    maxX,
    maxY,
    strength,
    innerFactor,
    disabled,
  });

  const top = zonePadding?.top ?? DEFAULT_ZONE_PADDING;
  const right = zonePadding?.right ?? DEFAULT_ZONE_PADDING;
  const bottom = zonePadding?.bottom ?? DEFAULT_ZONE_PADDING;
  const left = zonePadding?.left ?? DEFAULT_ZONE_PADDING;

  const zoneStyle: CSSProperties = {
    padding: `${top}px ${right}px ${bottom}px ${left}px`,
    margin: `-${top}px -${right}px -${bottom}px -${left}px`,
    ...style,
  };

  const zoneClassName = className
    ? `magnetic-zone ${className}`
    : "magnetic-zone";

  return (
    <span ref={zoneRef} className={zoneClassName} style={zoneStyle}>
      {typeof children === "function" ? (
        // eslint-disable-next-line react-hooks/refs -- RefCallbacks only write refs on commit, never read during render
        children({ buttonRef: setButtonRef, innerRef: setInnerRef })
      ) : (
        <span ref={setButtonRef} className="magnetic-target">
          {children}
        </span>
      )}
    </span>
  );
}

export default Magnetic;
