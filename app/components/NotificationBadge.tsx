import React, { useEffect, useState, memo, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import { useUser } from '../context/UserContext';
import { db } from '../../firebaseConfig';
import { collection, query, where, onSnapshot, getDocs, updateDoc, doc } from 'firebase/firestore';

interface NotificationBadgeProps {
  color?: string;
  clearOnScreenOpen?: boolean; // If true, clears notifications when screen is opened
}

const NotificationBadge: React.FC<NotificationBadgeProps> = memo(({ color = '#FF3B30', clearOnScreenOpen = false }) => {
  const { name } = useUser();
  const [hasUnread, setHasUnread] = useState(false);

  // Listen for unread notifications
  useEffect(() => {
    if (!name) return;
    let unsubscribe: (() => void) | null = null;
    let userDocId: string | null = null;

    (async () => {
      // Find user doc
      const usersRef = collection(db, 'users');
      const userQuery = query(usersRef, where('name', '==', name));
      const userSnapshot = await getDocs(userQuery);
      if (userSnapshot.empty) return;
      userDocId = userSnapshot.docs[0].id;
      const notificationsRef = collection(db, 'users', userDocId, 'notifications');
      const unreadQuery = query(notificationsRef, where('read', '==', false));
      unsubscribe = onSnapshot(unreadQuery, (snapshot) => {
        setHasUnread(snapshot.size > 0);
      });
    })();
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [name]);

  // Optionally clear all unread notifications when the screen is opened
  useEffect(() => {
    if (!name || !clearOnScreenOpen) return;
    (async () => {
      const usersRef = collection(db, 'users');
      const userQuery = query(usersRef, where('name', '==', name));
      const userSnapshot = await getDocs(userQuery);
      if (userSnapshot.empty) return;
      const userDocId = userSnapshot.docs[0].id;
      const notificationsRef = collection(db, 'users', userDocId, 'notifications');
      const unreadQuery = query(notificationsRef, where('read', '==', false));
      const unreadSnapshot = await getDocs(unreadQuery);
      // Mark all as read
      for (const docSnap of unreadSnapshot.docs) {
        await updateDoc(doc(notificationsRef, docSnap.id), { read: true });
      }
    })();
  }, [name, clearOnScreenOpen]);

  if (!hasUnread) return null;
  return <View style={[styles.dot, { backgroundColor: color }]} />;
});

const styles = StyleSheet.create({
  dot: {
    position: 'absolute',
    right: -2,
    top: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF3B30',
    borderWidth: 1,
    borderColor: 'white',
  },
});

NotificationBadge.displayName = 'NotificationBadge';
export default NotificationBadge; 