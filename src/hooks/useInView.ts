import { useEffect, useRef, useState, RefObject } from 'react';

interface UseInViewOptions extends IntersectionObserverInit {
  /** Stay true after the first time the element enters view. */
  once?: boolean;
}

export function useInView<T extends Element = HTMLDivElement>(
  options: UseInViewOptions = {}
): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const { once, ...observerOptions } = options;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (once) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
          }
        } else {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px', ...observerOptions }
    );

    const node = ref.current;
    if (node) observer.observe(node);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return [ref, inView];
}
