import { useEffect, useRef } from 'react';

/**
 * Registers a browser history entry while an inner view/modal is open,
 * so pressing Back (or swiping back on iPhone Safari) closes it instead of leaving the app.
 */
export function useBackHandler(isOpen: boolean, onBack: () => void) {
  const pushedRef = useRef(false);
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!isOpen) return;
    if (!pushedRef.current) {
      window.history.pushState({ irontrackModal: true }, '');
      pushedRef.current = true;
    }
    const handlePop = () => {
      pushedRef.current = false;
      onBackRef.current();
    };
    window.addEventListener('popstate', handlePop);
    return () => {
      window.removeEventListener('popstate', handlePop);
      pushedRef.current = false;
    };
  }, [isOpen]);
}
