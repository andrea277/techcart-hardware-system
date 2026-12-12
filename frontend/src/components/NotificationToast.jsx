import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function NotificationToast() {
  const { notifications } = useAuth();

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="toast-stack" role="region" aria-live="polite" aria-label="Live notifications">
      {notifications.map((n) => (
        <div key={n.id} className={`toast toast-${n.type}`}>
          <strong>{n.title}</strong>
          <p>{n.message}</p>
        </div>
      ))}
    </div>
  );
}