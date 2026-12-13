import { type RefObject, useCallback, useEffect, useRef, useSyncExternalStore } from 'react';

const scrollStep = 420;
const nodeHalfWidth = 100;
const dragThreshold = 6;
const edgeTolerance = 4;

function readEdges(region: HTMLElement | null): string {
  if (!region) return '00';
  const maxScroll = region.scrollWidth - region.clientWidth;
  const canPrevious = region.scrollLeft > edgeTolerance;
  const canNext = region.scrollLeft < maxScroll - edgeTolerance;
  return `${canPrevious ? '1' : '0'}${canNext ? '1' : '0'}`;
}

function useDragToScroll(regionRef: RefObject<HTMLDivElement | null>, ready: boolean) {
  useEffect(() => {
    const region = regionRef.current;
    if (!region) return;
    let startX = 0;
    let startScroll = 0;
    let pressed = false;
    let dragged = false;

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      pressed = true;
      dragged = false;
      startX = event.clientX;
      startScroll = region.scrollLeft;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!pressed) return;
      const delta = event.clientX - startX;
      if (!dragged && Math.abs(delta) < dragThreshold) return;
      if (!dragged) {
        dragged = true;
        region.setPointerCapture(event.pointerId);
        region.setAttribute('data-dragging', 'true');
      }
      region.scrollLeft = startScroll - delta;
    };
    const onPointerUp = (event: PointerEvent) => {
      pressed = false;
      region.removeAttribute('data-dragging');
      if (region.hasPointerCapture(event.pointerId)) region.releasePointerCapture(event.pointerId);
    };
    const onClick = (event: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      event.preventDefault();
      event.stopPropagation();
    };
    const onDragStart = (event: DragEvent) => {
      event.preventDefault();
    };

    region.addEventListener('pointerdown', onPointerDown);
    region.addEventListener('pointermove', onPointerMove);
    region.addEventListener('pointerup', onPointerUp);
    region.addEventListener('pointercancel', onPointerUp);
    region.addEventListener('click', onClick, true);
    region.addEventListener('dragstart', onDragStart);
    return () => {
      region.removeEventListener('pointerdown', onPointerDown);
      region.removeEventListener('pointermove', onPointerMove);
      region.removeEventListener('pointerup', onPointerUp);
      region.removeEventListener('pointercancel', onPointerUp);
      region.removeEventListener('click', onClick, true);
      region.removeEventListener('dragstart', onDragStart);
    };
  }, [regionRef, ready]);
}

function useScrollEdges(regionRef: RefObject<HTMLDivElement | null>, ready: boolean) {
  const subscribe = useCallback(
    (notify: () => void) => {
      const region = ready ? regionRef.current : null;
      if (!region) return () => undefined;
      region.addEventListener('scroll', notify, { passive: true });
      const observer = new ResizeObserver(notify);
      observer.observe(region);
      return () => {
        region.removeEventListener('scroll', notify);
        observer.disconnect();
      };
    },
    [regionRef, ready],
  );
  const edges = useSyncExternalStore(
    subscribe,
    () => readEdges(regionRef.current),
    () => '00',
  );
  return { canPrevious: edges.startsWith('1'), canNext: edges.endsWith('1') };
}

export function useTrailScroll(ready: boolean) {
  const regionRef = useRef<HTMLDivElement>(null);
  useDragToScroll(regionRef, ready);
  const edges = useScrollEdges(regionRef, ready);

  useEffect(() => {
    const region = regionRef.current;
    const current = region?.querySelector<HTMLElement>('[data-current="true"]');
    if (!region || !current) return;
    const target = current.offsetLeft + nodeHalfWidth - region.clientWidth / 2;
    region.scrollTo({ left: Math.max(0, target) });
  }, [ready]);

  function scroll(direction: 1 | -1) {
    regionRef.current?.scrollBy({ left: direction * scrollStep, behavior: 'smooth' });
  }
  return {
    regionRef,
    canPrevious: edges.canPrevious,
    canNext: edges.canNext,
    scrollPrevious: () => {
      scroll(-1);
    },
    scrollNext: () => {
      scroll(1);
    },
  };
}
