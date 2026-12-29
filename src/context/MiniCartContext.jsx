import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const MiniCartContext = createContext({
  isOpen: false,
  refreshKey: 0,
  openCart: () => {},
  closeCart: () => {},
  notifyCartChanged: () => {},
});

export function MiniCartProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const openCart = useCallback(() => {
    setRefreshKey((k) => k + 1);
    setIsOpen(true);
  }, []);

  const closeCart = useCallback(() => setIsOpen(false), []);

  const notifyCartChanged = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const value = useMemo(
    () => ({ isOpen, refreshKey, openCart, closeCart, notifyCartChanged }),
    [isOpen, refreshKey, openCart, closeCart, notifyCartChanged]
  );

  return <MiniCartContext.Provider value={value}>{children}</MiniCartContext.Provider>;
}

export function useMiniCart() {
  return useContext(MiniCartContext);
}
