import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { toBoardPoint, toClientPoint } from './geometry';
import type { BoardPoint, Size } from './geometry';
import { IDLE, transition } from './gestureMachine';
import type { Gesture, GestureConfig, GestureEvent, Outcome, PressTarget } from './gestureMachine';

interface UseGestureOptions<Id> {
  readonly boardRef: RefObject<HTMLElement | null>;
  readonly trashRef: RefObject<HTMLElement | null>;
  readonly minSize: Size;
  readonly threshold: number;
  readonly onOutcome: (outcome: Outcome<Id>) => void;
}

export function useGesture<Id>({
  boardRef,
  trashRef,
  minSize,
  threshold,
  onOutcome,
}: UseGestureOptions<Id>) {
  const [gesture, setGesture] = useState<Gesture<Id>>(IDLE);
  const onOutcomeRef = useRef(onOutcome);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onOutcomeRef.current = onOutcome;
  });
  useEffect(() => () => stopRef.current?.(), []);

  const press = useCallback(
    (event: ReactPointerEvent<HTMLElement>, target: PressTarget<Id>): boolean => {
      const board = boardRef.current;
      if (event.button !== 0 || stopRef.current !== null || !board) return false;

      // Measured once per gesture: reading layout on every move would force reflows.
      const box = board.getBoundingClientRect();
      const trashBox = trashRef.current?.getBoundingClientRect();
      const config: GestureConfig = {
        bounds: { width: box.width, height: box.height },
        minSize,
        threshold,
        trash: trashBox
          ? {
              x: trashBox.left - box.left,
              y: trashBox.top - box.top,
              width: trashBox.width,
              height: trashBox.height,
            }
          : null,
      };
      const toBoard = (e: { clientX: number; clientY: number }) =>
        toBoardPoint(toClientPoint(e), box);
      const element = event.currentTarget;
      const { pointerId } = event;
      let current: Gesture<Id> = IDLE;
      let frame = 0;
      let latest: BoardPoint | null = null;

      const apply = (gestureEvent: GestureEvent<Id>) => {
        const next = transition(current, gestureEvent, config);
        current = next.gesture;
        setGesture(current);
        if (next.outcome) onOutcomeRef.current(next.outcome);
      };
      const flush = () => {
        frame = 0;
        if (latest) apply({ type: 'move', point: latest });
        latest = null;
      };
      // Listeners go before the capture is released, or lostpointercapture would re-enter as a cancel.
      const stop = () => {
        cancelAnimationFrame(frame);
        element.removeEventListener('pointermove', onMove);
        element.removeEventListener('pointerup', onUp);
        element.removeEventListener('pointercancel', onPointerCancel);
        element.removeEventListener('lostpointercapture', onPointerCancel);
        window.removeEventListener('keydown', onKey);
        if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
        stopRef.current = null;
      };
      // Pointer events can fire faster than the display refreshes: one update per frame.
      const onMove = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return;
        latest = toBoard(e);
        if (frame === 0) frame = requestAnimationFrame(flush);
      };
      // Stop first: if onOutcome throws, the gesture must not stay stuck.
      const onUp = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return;
        stop();
        apply({ type: 'release', point: toBoard(e) });
      };
      const cancel = () => {
        stop();
        apply({ type: 'cancel' });
      };
      const onPointerCancel = (e: PointerEvent) => {
        if (e.pointerId === pointerId) cancel();
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') cancel();
      };

      // Capture keeps move and up events on this element even outside the window.
      element.setPointerCapture(pointerId);
      element.addEventListener('pointermove', onMove);
      element.addEventListener('pointerup', onUp);
      element.addEventListener('pointercancel', onPointerCancel);
      element.addEventListener('lostpointercapture', onPointerCancel);
      window.addEventListener('keydown', onKey);
      stopRef.current = stop;
      apply({ type: 'press', point: toBoard(event), target });
      return true;
    },
    [boardRef, trashRef, minSize, threshold],
  );

  return { gesture, press };
}
