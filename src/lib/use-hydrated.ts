import { useSyncExternalStore } from 'react';

// Server HTML can be visible before React can handle an action.
const subscribe = () => () => {};
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
