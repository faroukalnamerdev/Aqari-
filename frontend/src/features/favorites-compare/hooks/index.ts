/**
 * Feature: favorites-compare — hooks/
 * Provides favorite state synchronization (same-tab & cross-tab) and comparison helpers.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addPropertyFavorite,
  fetchAvailableProperties,
  fetchMyFavorites,
  fetchPropertyById,
  removePropertyFavorite,
} from '../services';
import {
  MAX_COMPARE_PROPERTIES,
  type FavoriteItem,
  type PropertySummary,
} from '../types';
import { canAddToComparison, computeComparisonMetrics } from '../utils';

export { canAddToComparison, computeComparisonMetrics };

const SYNC_EVENT_NAME = 'aqari:favorites-updated';
const SYNC_CHANNEL_NAME = 'aqari-favorites-sync';

function broadcastFavoritesSync(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SYNC_EVENT_NAME));
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.postMessage({ updatedAt: Date.now() });
      channel.close();
    }
  } catch {
    // Ignore BroadcastChannel errors in restricted browsers
  }
}

export function useFavorites() {
  const [items, setItems] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [mutatingIds, setMutatingIds] = useState<Set<string>>(new Set());
  const [propertyDetailsAvailable, setPropertyDetailsAvailable] =
    useState<boolean>(true);

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchMyFavorites(1, 50);
      setPropertyDetailsAvailable(response.propertyDetailsAvailable);

      let enriched = response.items;
      // If backend could not join Property details yet, try fetching via existing Property API
      if (!response.propertyDetailsAvailable && response.items.length > 0) {
        const results = await Promise.allSettled(
          response.items.map((fav) => fetchPropertyById(fav.propertyId)),
        );
        enriched = response.items.map((fav, idx) => {
          const settled = results[idx];
          return settled.status === 'fulfilled'
            ? { ...fav, property: settled.value }
            : fav;
        });
      }

      setItems(enriched);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'تعذر تحميل العقارات المفضلة.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  // Synchronize favorites state across components and browser tabs
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleSync = () => {
      void loadFavorites();
    };
    window.addEventListener(SYNC_EVENT_NAME, handleSync);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.onmessage = () => {
          void loadFavorites();
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      window.removeEventListener(SYNC_EVENT_NAME, handleSync);
      channel?.close();
    };
  }, [loadFavorites]);

  const favoriteIds = useMemo(
    () => new Set(items.map((item) => item.propertyId)),
    [items],
  );

  const addFavorite = useCallback(
    async (propertyId: string, property?: PropertySummary) => {
      setError(null);
      setMutatingIds((prev) => new Set(prev).add(propertyId));
      const optimisticItem: FavoriteItem = {
        id: `pending-${propertyId}`,
        userId: '',
        propertyId,
        createdAt: new Date().toISOString(),
        property: property ?? null,
      };
      setItems((prev) =>
        prev.some((item) => item.propertyId === propertyId)
          ? prev
          : [optimisticItem, ...prev],
      );

      try {
        const created = await addPropertyFavorite(propertyId);
        setItems((prev) =>
          prev.map((item) =>
            item.propertyId === propertyId
              ? {
                  ...item,
                  id: created.id,
                  userId: created.userId,
                  createdAt: created.createdAt,
                }
              : item,
          ),
        );
        broadcastFavoritesSync();
      } catch (err) {
        // Rollback optimistic add
        setItems((prev) =>
          prev.filter((item) => item.propertyId !== propertyId),
        );
        setError(
          err instanceof Error
            ? err.message
            : 'تعذر إضافة العقار إلى المفضلة.',
        );
      } finally {
        setMutatingIds((prev) => {
          const next = new Set(prev);
          next.delete(propertyId);
          return next;
        });
      }
    },
    [],
  );

  const removeFavorite = useCallback(async (propertyId: string) => {
    setError(null);
    setMutatingIds((prev) => new Set(prev).add(propertyId));

    let snapshot: FavoriteItem[] = [];
    setItems((prev) => {
      snapshot = prev;
      return prev.filter((item) => item.propertyId !== propertyId);
    });

    try {
      await removePropertyFavorite(propertyId);
      broadcastFavoritesSync();
    } catch (err) {
      // Rollback optimistic removal
      setItems(snapshot);
      setError(
        err instanceof Error
          ? err.message
          : 'تعذر إزالة العقار من المفضلة.',
      );
    } finally {
      setMutatingIds((prev) => {
        const next = new Set(prev);
        next.delete(propertyId);
        return next;
      });
    }
  }, []);

  const toggleFavorite = useCallback(
    async (propertyId: string, property?: PropertySummary) => {
      if (favoriteIds.has(propertyId)) {
        await removeFavorite(propertyId);
      } else {
        await addFavorite(propertyId, property);
      }
    },
    [favoriteIds, addFavorite, removeFavorite],
  );

  return {
    items,
    favoriteIds,
    loading,
    error,
    mutatingIds,
    propertyDetailsAvailable,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    refreshFavorites: loadFavorites,
  };
}

export function usePropertyComparison() {
  const [selected, setSelected] = useState<PropertySummary[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<PropertySummary[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const loadCatalog = useCallback(async (search?: string) => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const properties = await fetchAvailableProperties(search);
      setCatalog(properties);
    } catch (err) {
      setCatalogError(
        err instanceof Error
          ? err.message
          : 'تعذر جلب قائمة العقارات من واجهة العقارات الحالية.',
      );
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const addProperty = useCallback((property: PropertySummary) => {
    setSelected((prev) => {
      const check = canAddToComparison(prev, property.id);
      if (!check.allowed) {
        setNotice(check.reason ?? null);
        return prev;
      }
      setNotice(null);
      return [...prev, property];
    });
  }, []);

  const addPropertyById = useCallback(async (propertyId: string) => {
    setNotice(null);
    try {
      const property = await fetchPropertyById(propertyId);
      setSelected((prev) => {
        const check = canAddToComparison(prev, property.id);
        if (!check.allowed) {
          setNotice(check.reason ?? null);
          return prev;
        }
        return [...prev, property];
      });
    } catch (err) {
      setNotice(
        err instanceof Error
          ? err.message
          : 'تعذر جلب بيانات العقار للمقارنة.',
      );
    }
  }, []);

  const removeProperty = useCallback((propertyId: string) => {
    setNotice(null);
    setSelected((prev) => prev.filter((item) => item.id !== propertyId));
  }, []);

  const clearAll = useCallback(() => {
    setNotice(null);
    setSelected([]);
  }, []);

  const metrics = useMemo(() => computeComparisonMetrics(selected), [selected]);
  const selectedIds = useMemo(
    () => new Set(selected.map((item) => item.id)),
    [selected],
  );

  return {
    selected,
    selectedIds,
    metrics,
    notice,
    catalog,
    catalogLoading,
    catalogError,
    maxProperties: MAX_COMPARE_PROPERTIES,
    addProperty,
    addPropertyById,
    removeProperty,
    clearAll,
    loadCatalog,
    clearNotice: () => setNotice(null),
  };
}
