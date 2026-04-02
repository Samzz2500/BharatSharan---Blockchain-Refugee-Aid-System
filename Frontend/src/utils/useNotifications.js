import { useState, useEffect } from 'react';
import { STATUS_LABELS } from './roles.js';

/**
 * Polls aid requests for a refugee and returns unread notifications.
 * Persists seen request statuses in localStorage so badge clears on view.
 */
export function useNotifications(requests, refugeeId) {
  const storageKey = `notif_seen_${refugeeId}`;
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!requests || !refugeeId) return;

    const seen = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const newNotifs = [];

    requests.forEach((req, i) => {
      const status = STATUS_LABELS[Number(req.status)] || req.status;
      const key = `${i}_${status}`;
      if (!seen[key] && (status === 'Approved' || status === 'Fulfilled' || status === 'Rejected')) {
        newNotifs.push({
          id: key,
          index: i,
          aidType: req.aidType,
          status,
          govNote: req.govNote,
          ngoNote: req.ngoNote,
        });
      }
    });

    setNotifications(newNotifs);
  }, [requests, refugeeId]);

  function markAllRead() {
    const seen = JSON.parse(localStorage.getItem(storageKey) || '{}');
    notifications.forEach(n => { seen[n.id] = true; });
    localStorage.setItem(storageKey, JSON.stringify(seen));
    setNotifications([]);
  }

  return { notifications, markAllRead };
}
