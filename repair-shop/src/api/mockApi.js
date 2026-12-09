// Mock API that filters data based on the logged-in user
import { shops } from '../data/mockData.js';

/**
 * Returns list of shops visible to the given user.
 * For owners: returns all shops they own.
 * For staff (receptionist/technician): returns the single shop they belong to.
 * For others: returns empty array.
 */
export const getShops = (user) => {
  if (!user) return [];
  if (user.role === 'owner') {
    return shops.filter((s) => s.ownerId === user.ownerId);
  }
  if (user.role === 'receptionist' || user.role === 'technician') {
    return shops.filter((s) => s.id === user.shopId);
  }
  // customers and others see no shop list
  return [];
};

// Placeholder functions for future API methods
export const getCustomers = () => [];
export const getJobs = () => [];
export const addJob = () => {};
export const updateJobStatus = () => {};
export const getParts = () => [];
