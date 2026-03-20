import React, { useState, useEffect } from 'react';
import { syncOfflineQueue } from '../services/api';

const OfflineIndicator: React.FC = () => {
  const [queueLength, setQueueLength] = useState(0);

  useEffect(() => {
    const updateQueue = () => {
      const stored = localStorage.getItem('offlineQueue');
      const queue = stored ? JSON.parse(stored) : [];
      setQueueLength(queue.length);
    };
    updateQueue();
    // Listen for storage changes (in case other tabs modify queue)
    window.addEventListener('storage', updateQueue);
    // Also listen for online/offline events to update sync status
    window.addEventListener('online', updateQueue);
    window.addEventListener('offline', updateQueue);
    return () => {
      window.removeEventListener('storage', updateQueue);
      window.removeEventListener('online', updateQueue);
      window.removeEventListener('offline', updateQueue);
    };
  }, []);

  const handleSync = async () => {
    await syncOfflineQueue();
    const stored = localStorage.getItem('offlineQueue');
    const queue = stored ? JSON.parse(stored) : [];
    setQueueLength(queue.length);
  };

  if (queueLength === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: 20,
      right: 20,
      background: '#ff9800',
      color: 'white',
      padding: '8px 12px',
      borderRadius: 20,
      fontSize: 14,
      cursor: 'pointer',
      zIndex: 1000,
    }} onClick={handleSync}>
      {queueLength} pending action{queueLength !== 1 ? 's' : ''} – Click to sync
    </div>
  );
};

export default OfflineIndicator;
export {}