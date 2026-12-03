import { router } from '@inertiajs/react';
import { useEffect } from 'react';

export function useUnsavedChangesGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    const removeGuard = router.on('before', (event) => {
      if (event.detail.visit.method !== 'get') return;
      return window.confirm('You have unsaved changes. Leave without saving?');
    });
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      removeGuard();
    };
  }, [dirty]);
}
