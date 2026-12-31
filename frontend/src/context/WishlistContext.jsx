import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { wishlistApi } from '../modules/tenant/wishlist/wishlist.api';
import { extractApiError } from '../services/api';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const isTenant = isAuthenticated && user?.role === 'tenant' && user?.accountStatus === 'active';

  const [wishlistProperties, setWishlistProperties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pendingIds, setPendingIds] = useState(new Set());

  const refreshWishlist = useCallback(async () => {
    if (!isTenant) {
      setWishlistProperties([]);
      return;
    }
    setLoading(true);
    try {
      const res = await wishlistApi.getMyWishlist();
      setWishlistProperties(res?.data?.properties || []);
    } catch {
      setWishlistProperties([]);
    } finally {
      setLoading(false);
    }
  }, [isTenant]);

  useEffect(() => {
    if (!isTenant) {
      setWishlistProperties([]);
      setPendingIds(new Set());
      return;
    }
    refreshWishlist();
  }, [isTenant, user?.id, refreshWishlist]);

  const wishlistIdSet = useMemo(
    () => new Set(wishlistProperties.map((p) => p.id)),
    [wishlistProperties]
  );

  const isWishlisted = useCallback((propertyId) => wishlistIdSet.has(propertyId), [wishlistIdSet]);
  const isToggling = useCallback((propertyId) => pendingIds.has(propertyId), [pendingIds]);

  const toggleWishlist = useCallback(
    async (propertyId) => {
      if (!isTenant || !propertyId || pendingIds.has(propertyId)) {
        return false;
      }

      const currentlySaved = wishlistIdSet.has(propertyId);
      setPendingIds((prev) => new Set(prev).add(propertyId));

      try {
        if (currentlySaved) {
          await wishlistApi.removeFromWishlist(propertyId);
          setWishlistProperties((prev) => prev.filter((p) => p.id !== propertyId));
          showToast({
            type: 'info',
            title: 'Removed from Wishlist',
            message: 'PG accommodation removed from your saved list.',
          });
        } else {
          const res = await wishlistApi.addToWishlist(propertyId);
          const addedProp = res?.data?.property;
          if (addedProp) {
            setWishlistProperties((prev) => [
              { ...addedProp, savedAt: res?.data?.savedAt || new Date().toISOString() },
              ...prev.filter((p) => p.id !== addedProp.id),
            ]);
          }
          showToast({
            type: 'success',
            title: 'Saved to Wishlist',
            message: addedProp?.name
              ? `${addedProp.name} saved to your wishlist.`
              : 'PG accommodation saved to your wishlist.',
          });
        }
        return true;
      } catch (err) {
        showToast({
          type: 'error',
          title: 'Wishlist Update Failed',
          message: extractApiError(err, 'Unable to update wishlist.'),
        });
        return false;
      } finally {
        setPendingIds((prev) => {
          const next = new Set(prev);
          next.delete(propertyId);
          return next;
        });
      }
    },
    [isTenant, pendingIds, wishlistIdSet, showToast]
  );

  const value = useMemo(
    () => ({
      isTenant,
      wishlistProperties,
      wishlistCount: wishlistProperties.length,
      loading,
      isWishlisted,
      isToggling,
      toggleWishlist,
      refreshWishlist,
    }),
    [
      isTenant,
      wishlistProperties,
      loading,
      isWishlisted,
      isToggling,
      toggleWishlist,
      refreshWishlist,
    ]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider.');
  }
  return ctx;
}
