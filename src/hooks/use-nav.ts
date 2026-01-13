'use client';

/**
 * Hook for filtering navigation items
 * Simplified version without RBAC (no authentication required)
 */

import { useMemo } from 'react';
import type { NavItem } from '@/types';

/**
 * Hook to filter navigation items
 * Returns all items since no authentication is required
 *
 * @param items - Array of navigation items to filter
 * @returns All items (no filtering needed without auth)
 */
export function useFilteredNavItems(items: NavItem[]) {
  return useMemo(() => items, [items]);
}
