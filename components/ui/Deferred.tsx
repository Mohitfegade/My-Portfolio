"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { markReady } from "@/lib/readiness";

const noop = () => {};

const DeferredReadyContext = createContext<() => void>(noop);

/**
 * Returns a stable callback a deferred child calls once it has finished
 * rendering/hydrating so the placeholder can cross-fade out immediately.
 */
export function useDeferredReady(): () => void {
  return useContext(DeferredReadyContext);
}

export interface DeferredProps {
  id?: string;
  minHeight?: string;
  rootMargin?: string;
  placeholder?: ReactNode;
  fadeMs?: number;
  timeoutMs?: number;
  className?: string;
  children: ReactNode;
}

export function Deferred({
  id,
  minHeight,
  rootMargin = "600px",
  placeholder,
  fadeMs = 260,
  timeoutMs = 4000,
  className,
  children,
}: DeferredProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [showPlaceholder, setShowPlaceholder] = useState(Boolean(placeholder));
  const readyRef = useRef(false);

  const signalReady = useCallback(() => {
    if (readyRef.current) return;
    readyRef.current = true;
    setReady(true);
    if (id) {
      markReady(id);
    }
  }, [id]);

  // Observe intersection to mount children when approaching the viewport.
  useEffect(() => {
    if (mounted) return;
    const node = wrapperRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setMounted(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setMounted(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [mounted, rootMargin]);

  // Guarantee placeholder cross-fade even if the child never calls signalReady.
  useEffect(() => {
    if (!mounted || ready) return;
    const timer = window.setTimeout(signalReady, timeoutMs);
    return () => window.clearTimeout(timer);
  }, [mounted, ready, timeoutMs, signalReady]);

  // Remove the faded placeholder from layout/paint once the transition ends.
  useEffect(() => {
    if (!ready || !showPlaceholder) return;
    const timer = window.setTimeout(() => {
      setShowPlaceholder(false);
    }, Math.max(fadeMs, 0) + 20);
    return () => window.clearTimeout(timer);
  }, [ready, showPlaceholder, fadeMs]);

  const hasPlaceholder = Boolean(placeholder);
  const contentVisible = !hasPlaceholder || ready;

  return (
    <div
      ref={wrapperRef}
      id={id}
      className={className ? `relative ${className}` : "relative"}
      style={minHeight ? { minHeight } : undefined}
    >
      {mounted && (
        <DeferredReadyContext.Provider value={signalReady}>
          <div
            style={
              hasPlaceholder
                ? {
                    opacity: contentVisible ? 1 : 0,
                    transition: `opacity ${fadeMs}ms ease`,
                  }
                : undefined
            }
          >
            {children}
          </div>
        </DeferredReadyContext.Provider>
      )}

      {placeholder && showPlaceholder && (
        <div
          aria-hidden={ready}
          className="absolute inset-0 z-10"
          style={{
            opacity: ready ? 0 : 1,
            pointerEvents: ready ? "none" : "auto",
            transition: `opacity ${fadeMs}ms ease`,
          }}
        >
          {placeholder}
        </div>
      )}
    </div>
  );
}

export default Deferred;
