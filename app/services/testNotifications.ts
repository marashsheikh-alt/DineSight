import * as Notifications from 'expo-notifications';
import { Alert, Platform } from 'react-native';
import * as Device from 'expo-device';
import { registerForPushNotifications, sendLocalNotification, savePushToken } from './notificationService';
import { db } from '../../firebaseConfig';
import { collection, query, where, getDocs } from 'firebase/firestore';

/**
 * Test function to send a local notification
 * Useful for debugging the notification system
 */
export async function testSendLocalNotification() {
  try {
    // First check if we have permissions
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      const { status: newStatus } = await Notifications.requestPermissionsAsync();
      if (newStatus !== 'granted') {
        Alert.alert('Permission Denied', 'Cannot send test notification without permission');
        return false;
      }
    }
    
    // Send a test notification
    await sendLocalNotification(
      'Test Notification',
      'This is a test notification sent on ' + new Date().toLocaleTimeString(),
      { screen: 'Admin/CustomRequests' }
    );
    
    Alert.alert('Test Notification Sent', 'Check your notification center');
    return true;
  } catch (error) {
    console.error('Failed to send test notification:', error);
    Alert.alert('Error', 'Failed to send test notification');
    return false;
  }
}

/**
 * Test function to check if notifications are properly set up
 * Returns detailed diagnostics information
 */
export async function checkNotificationsSetup() {
  try {
    const diagnostics = {
      platform: Platform.OS,
      isDevice: Device.isDevice,
      deviceName: Device.deviceName || 'unknown',
      permissionStatus: '',
      hasToken: false,
      token: '',
      notificationsConfigured: true
    };
    
    // Check permissions
    const { status } = await Notifications.getPermissionsAsync();
    diagnostics.permissionStatus = status;
    
    // Try to get a token
    const token = await registerForPushNotifications();
    diagnostics.hasToken = !!token;
    diagnostics.token = token || 'none';
    
    // Try to update the token in Firestore
    if (token) {
      await updateUserToken(token);
    }
    
    // Show results to user
    Alert.alert(
      'Notification Diagnostics',
      `Device: ${diagnostics.deviceName}\n` +
      `Platform: ${diagnostics.platform}\n` +
      `Permission: ${diagnostics.permissionStatus}\n` +
      `Push Token: ${diagnostics.token}\n\n` +
      'Your app is listening for new notification records in your database collection. ' +
      'When a customer sends a request to your restaurant, it will create a notification record, ' +
      'and your app will automatically show a local notification on this device.'
    );
    
    return diagnostics;
  } catch (error) {
    console.error('Error checking notification setup:', error);
    Alert.alert('Error', 'Failed to check notification setup');
    return null;
  }
}

/**
 * Update the current user's token in the database
 */
export async function updateUserToken(token: string) {
  try {
    // Get the current user's name from the device
    const deviceName = Device.deviceName || '';
    if (!deviceName) return false;
    
    // Find all users with restaurant account type
    const usersRef = collection(db, 'users');
    const restaurantQuery = query(usersRef, where('accountType', '==', 'restaurant'));
    const querySnapshot = await getDocs(restaurantQuery);
    
    for (const docSnap of querySnapshot.docs) {
      const userData = docSnap.data();
      
      // Find the restaurant user document and update its token
      if (userData.name) {
        const userId = docSnap.id;
        await savePushToken(userId, token);
        console.log(`Updated token for user: ${userData.name}`);
        return true;
      }
    }
    
    return false;
  } catch (error) {
    console.error('Error updating token:', error);
    return false;
  }
}

/**
 * Refresh the push notification token and update it in the database
 */
export async function refreshPushToken(userName: string) {
  try {
    // Generate a new token
    const token = await registerForPushNotifications();
    if (!token) {
      Alert.alert('Error', 'Failed to generate a new push token');
      return false;
    }
    
    // Find user by name
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('name', '==', userName));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      Alert.alert('Error', 'User not found in database');
      return false;
    }
    
    // Update token for the user
    const userDoc = querySnapshot.docs[0];
    await savePushToken(userDoc.id, token);
    
    Alert.alert('Success', 'Push token refreshed successfully');
    return true;
  } catch (error) {
    console.error('Error refreshing push token:', error);
    Alert.alert('Error', 'Failed to refresh push token');
    return false;
  }
} 

const testNotificationsService = {
  testSendLocalNotification,
  checkNotificationsSetup,
  updateUserToken,
  refreshPushToken
};

export default testNotificationsService; 