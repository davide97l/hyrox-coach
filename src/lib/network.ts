/**
 * Network connectivity utilities
 */

/**
 * Check if the device has an active internet connection
 * @returns true if online, false if offline
 */
export const isOnline = (): boolean => {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine;
};

/**
 * Add listener for online/offline events
 * @param onStatusChange Callback when network status changes
 * @returns Cleanup function to remove listeners
 */
export const addNetworkListener = (onStatusChange: (online: boolean) => void): (() => void) => {
  const handleOnline = () => onStatusChange(true);
  const handleOffline = () => onStatusChange(false);
  
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
};
