import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { db } from '../../firebaseConfig';
import { 
  doc, 
  updateDoc, 
  getDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  setDoc,
  addDoc, 
  serverTimestamp,
  onSnapshot
} from 'firebase/firestore';

// Check if we're in Expo Go (remote push notifications don't work in Expo Go)
// Expo Go is detected when appOwnership is 'expo' and we're in a managed workflow
const isExpoGo = Constants.appOwnership === 'expo';

// Configure how notifications appear when the app is in the foreground
// Wrap in try-catch to prevent crashes if notifications aren't available
try {
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});
} catch (error) {
  // Silently handle notification setup errors (e.g., in Expo Go or unsupported environments)
  // The app will still work, just without notification handling
  console.warn('Could not set up notification handler:', error);
}

/**
 * Register for push notifications and return the token
 * Note: Remote push notifications don't work in Expo Go (SDK 53+)
 * Local notifications will still work via Firestore watchers
 */
export async function registerForPushNotifications() {
  let token;
  
  if (Platform.OS === 'web') {
    console.log('Push notifications are not supported on web');
    return null;
  }
  
  if (!Device.isDevice) {
    console.log('Physical device is required for push notifications');
    return null;
  }

  // Check if we're in Expo Go
  if (isExpoGo) {
    console.log('⚠️ Running in Expo Go - remote push notifications are not available.');
    console.log('✅ Local notifications will still work via Firestore watchers.');
    // Still request permissions for local notifications
  }

  // Check if we have permission
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  // If we don't have permission, ask for it
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  // If we still don't have permission, return
  if (finalStatus !== 'granted') {
    console.log('Failed to get push token: permission not granted');
    return null;
  }
  
  try {
    // In Expo Go, we can't get real push tokens, so use a dev token
    // In development builds, we can get real tokens
    if (isExpoGo) {
      const deviceName = Device.deviceName || 'unknown-device';
      token = `DEV_PUSH_TOKEN_${deviceName}`;
      console.log('Using dev push token (Expo Go mode):', token);
    } else {
      // Try to get the real push token (works in development/production builds)
      try {
        const tokenData = await Notifications.getExpoPushTokenAsync({
          projectId: Constants.expoConfig?.extra?.eas?.projectId,
        });
        token = tokenData.data;
        console.log('Got real Expo push token:', token);
      } catch (error) {
        console.warn('Could not get Expo push token, using dev token:', error);
        const deviceName = Device.deviceName || 'unknown-device';
        token = `DEV_PUSH_TOKEN_${deviceName}`;
      }
    }
  } catch (error) {
    console.error('Error getting push token:', error);
    // Fallback to dev token
    const deviceName = Device.deviceName || 'unknown-device';
    token = `DEV_PUSH_TOKEN_${deviceName}`;
  }
  
  return token;
}

/**
 * Save the push token to the user's document in Firestore
 */
export async function savePushToken(userId: string, token: string) {
  if (!userId || !token) {
    console.log('User ID or token is missing');
    return false;
  }
  
  try {
    const userRef = doc(db, 'users', userId);
    
    // Check if document exists
    const docSnap = await getDoc(userRef);
    
    if (docSnap.exists()) {
      // Update existing document
      await updateDoc(userRef, {
        pushToken: token,
        lastTokenUpdate: serverTimestamp()
      });
    } else {
      // Create a new document if it doesn't exist
      console.log('User document not found, creating a new one');
      await setDoc(userRef, {
        pushToken: token,
        lastTokenUpdate: serverTimestamp()
      }, { merge: true });
    }
    
    console.log('Push token saved for user:', userId);
    return true;
    
  } catch (error) {
    console.error('Error saving push token:', error);
    return false;
  }
}

/**
 * Send a local notification to the device
 */
export async function sendLocalNotification(title: string, body: string, data: any = {}) {
  try {
    // Schedule a new notification
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
        badge: 1,
      },
      trigger: null, // null means show immediately
    });
    
    console.log('Local notification scheduled successfully');
    return true;
  } catch (error) {
    console.error('Error sending local notification:', error);
    return false;
  }
}

/**
 * Set up notification listeners to handle interactions
 * Call this in your root component
 */
export function setupNotificationListeners(navigationCallback: (data: any) => void) {
  // Handle notifications that are received while the app is foregrounded
  const foregroundSubscription = Notifications.addNotificationReceivedListener(notification => {
    console.log('Notification received in foreground!', notification);
  });

  // Handle notifications that are tapped by the user
  const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
    console.log('Notification response received!', response);
    
    // Extract notification data
    const data = response.notification.request.content.data;
    
    // Use the callback to navigate or perform other actions
    if (navigationCallback && data) {
      navigationCallback(data);
    }
  });

  // Return cleanup function
  // In Expo SDK 54+, subscriptions have a .remove() method
  return () => {
    if (foregroundSubscription && typeof foregroundSubscription.remove === 'function') {
      foregroundSubscription.remove();
    }
    if (responseSubscription && typeof responseSubscription.remove === 'function') {
      responseSubscription.remove();
    }
  };
}

/**
 * Send notifications to selected restaurants about a new custom meal request
 * This only creates records in the database - actual notifications will be triggered
 * on the restaurant's device when they listen for these changes
 */
export async function sendRequestNotificationToRestaurants(
  requestId: string,
  mealName: string,
  customerName: string,
  restaurantUserNames: string[]
) {
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('name', 'in', restaurantUserNames));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
      console.log('No restaurants found with the provided usernames');
      return 0;
    }
    let notificationsSent = 0;
    for (const restaurantDoc of querySnapshot.docs) {
      const restaurantData = restaurantDoc.data();
      const restaurantId = restaurantDoc.id;
      const restaurantName = restaurantData.name;
      try {
        const notificationsRef = collection(db, 'users', restaurantId, 'notifications');
        await addDoc(notificationsRef, {
          requestId,
          mealName,
          customerName,
          read: false,
          createdAt: serverTimestamp(),
          type: 'custom_meal_request',
          title: '🍽️ New Custom Meal Request',
          body: `🍽️ ${customerName} requested "${mealName}"`,
          screen: '/Admin/CustomRequests',
          data: { requestId },
        });
        console.log(`Notification record created for restaurant: ${restaurantName}`);
        notificationsSent++;
      } catch (error) {
        console.error(`Error creating notification for restaurant ${restaurantName}:`, error);
      }
    }
    return notificationsSent;
  } catch (error) {
    console.error('Error sending notifications to restaurants:', error);
    return 0;
  }
}

/**
 * Set up a watcher for notifications and trigger local notifications when new ones arrive
 * This function monitors the user's notifications collection for changes
 */
export function setupNotificationWatcher(userName: string) {
  if (!userName) {
    console.warn('No userName provided for notification watcher');
    return () => {};
  }

  // Placeholder for the unsubscribe function
  let unsubscribeNotifications: () => void = () => {};
  // Capture the time when we start listening to ignore past notifications
  const subscriptionStartTime = new Date();

  // Immediately find the user document and subscribe to their notifications
  (async () => {
    try {
    const usersRef = collection(db, 'users');
      const userQuery = query(usersRef, where('name', '==', userName));
      const userSnapshot = await getDocs(userQuery);

      if (userSnapshot.empty) {
        console.warn('No user found with name: ' + userName);
        return;
      }
      
      const userDoc = userSnapshot.docs[0];
      const notificationsRef = collection(db, 'users', userDoc.id, 'notifications');
      // Only fetch unread notifications; we'll skip older ones in code
      const notificationsQuery = query(
        notificationsRef, 
        where('read', '==', false)
      );

      unsubscribeNotifications = onSnapshot(
        notificationsQuery,
        async (snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const notification = change.doc.data();
              // Ignore notifications created before subscription started
              const createdAtField = notification.createdAt;
              const createdDate = createdAtField && typeof createdAtField.toDate === 'function'
                ? createdAtField.toDate()
                : new Date(createdAtField);
              if (!createdDate || createdDate <= subscriptionStartTime) {
                return;
              }
              // Send a local notification with emoji for clarity
        sendLocalNotification(
                notification.title || '🔔 New Notification',
          notification.body || 'You have a new notification',
          {
                  notificationId: change.doc.id,
            screen: notification.screen || '/Admin/CustomRequests',
            ...notification.data
          }
        );
              // Mark as read/sent to avoid duplicate alerts
              const notifRef = doc(db, 'users', userDoc.id, 'notifications', change.doc.id);
              updateDoc(notifRef, { read: true, sentAt: serverTimestamp() })
                .catch(err => console.error('Error marking notification read:', err));
            }
          });
        },
        (error) => {
          console.error('Error in notification watcher:', error);
        }
      );
  } catch (error) {
      console.error('Error setting up notification watcher:', error);
  }
  })();

  // Return cleanup to unsubscribe the notifications listener
  return () => unsubscribeNotifications();
}

/**
 * Send a notification to a customer about a restaurant's response to their custom meal request
 */
export async function sendResponseNotificationToCustomer(
  requestId: string,
  mealName: string,
  restaurantName: string,
  customerUserName: string,
  responseType: 'offer' | 'reject',
  price?: number,
  preparationTime?: number
) {
  try {
    // Find the customer's user document
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('name', '==', customerUserName));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      console.log(`Customer not found with username: ${customerUserName}`);
      return false;
    }
    
    // Get customer document
    const customerDoc = querySnapshot.docs[0];
    const customerId = customerDoc.id;
    
    // Create notification message based on response type
    let title, body;
    if (responseType === 'offer') {
      title = 'New Offer for Your Custom Meal';
      body = `${restaurantName} has offered to prepare ${mealName} for $${price} (${preparationTime} mins)`;
    } else {
      title = 'Request Declined';
      body = `${restaurantName} has declined to prepare ${mealName}`;
    }
    
    try {
      // Add notification to customer's subcollection
      const notificationsRef = collection(db, 'users', customerId, 'notifications');
      await addDoc(notificationsRef, {
        requestId,
        mealName,
        restaurantName,
        responseType,
        price,
        preparationTime,
        read: false,
        createdAt: serverTimestamp(),
        type: 'custom_meal_response'
      });
      
      console.log(`Response notification created for customer: ${customerUserName}`);
      return true;
    } catch (error) {
      console.error(`Error creating notification for customer ${customerUserName}:`, error);
      return false;
    }
  } catch (error) {
    console.error('Error sending notification to customer:', error);
    return false;
  }
}

/**
 * Set up listener for customer notifications
 * Similar to restaurant notification watcher but for customer notifications
 */
export function setupCustomerNotificationWatcher(customerName: string) {
  // No need to do anything if we don't have a customer name
  if (!customerName) return () => {};
  
  console.log(`Setting up notification watcher for customer: ${customerName}`);
  
  // First find the customer's user document by name
  const findCustomerAndWatch = async () => {
    try {
      // Query for users with matching name
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('name', '==', customerName));
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        console.log(`No user found with name: ${customerName}`);
        return () => {};
      }
      
      // Get the customer's user document
      const customerDoc = querySnapshot.docs[0];
      const customerId = customerDoc.id;
      
      console.log(`Found customer document with ID: ${customerId}, setting up notification listener`);
      
      // Set up real-time listener for new notifications
      const notificationsRef = collection(db, 'users', customerId, 'notifications');
      const unreadQuery = query(notificationsRef, where('read', '==', false));
      
      const unsubscribe = onSnapshot(
        unreadQuery,
        (snapshot) => {
          // Look for new documents that were just added
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const notification = change.doc.data();
              
              // Different notification types based on the notification content
              if (notification.type === 'custom_meal_response') {
                const responseType = notification.responseType;
                const title = responseType === 'offer' 
                  ? 'New Offer for Your Custom Meal' 
                  : 'Request Declined';
                
                const body = responseType === 'offer'
                  ? `${notification.restaurantName} has offered to prepare ${notification.mealName} for $${notification.price} (${notification.preparationTime} mins)`
                  : `${notification.restaurantName} has declined to prepare ${notification.mealName}`;
                
                // Send a local notification
                sendLocalNotification(
                  title,
                  body,
                  {
                    requestId: notification.requestId,
                    screen: 'Customer/Requests',
                    type: 'custom_meal_response'
                  }
                );
                
                console.log(`Local notification sent to customer for response from ${notification.restaurantName}`);
              }
            }
          });
        },
        (error) => {
          console.error('Error watching for customer notifications:', error);
        }
      );
      
      return unsubscribe;
    } catch (error) {
      console.error('Error setting up customer notification watcher:', error);
      return () => {};
    }
  };
  
  // Start the watcher and return the unsubscribe function
  let unsubscribePromise = findCustomerAndWatch();
  
  // Return a function that will unsubscribe when called
  return async () => {
    const unsubscribe = await unsubscribePromise;
    if (unsubscribe) unsubscribe();
  };
}

/**
 * Send notification to a restaurant when customer confirms their offer
 */
export async function sendOrderConfirmationToRestaurant(
  requestId: string,
  mealName: string,
  customerName: string,
  restaurantName: string,
) {
  try {
    // Find the restaurant user document
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('name', '==', restaurantName));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      console.log(`Restaurant not found with name: ${restaurantName}`);
      return false;
    }
    
    // Get restaurant document
    const restaurantDoc = querySnapshot.docs[0];
    const restaurantId = restaurantDoc.id;
    
    try {
      // Add notification to restaurant's subcollection
      const notificationsRef = collection(db, 'users', restaurantId, 'notifications');
      await addDoc(notificationsRef, {
        requestId,
        mealName,
        customerName,
        read: false,
        createdAt: serverTimestamp(),
        type: 'order_confirmation',
        title: 'Order Confirmed!',
        body: `${customerName} has confirmed their order for ${mealName}`,
        screen: '/Admin/CustomRequests'
      });
      
      console.log(`Order confirmation notification created for restaurant: ${restaurantName}`);
      return true;
    } catch (error) {
      console.error(`Error creating notification for restaurant ${restaurantName}:`, error);
      return false;
    }
  } catch (error) {
    console.error('Error sending order confirmation to restaurant:', error);
    return false;
  }
}

const notificationService = {
  registerForPushNotifications,
  savePushToken,
  sendLocalNotification,
  setupNotificationListeners,
  sendRequestNotificationToRestaurants,
  setupNotificationWatcher,
  sendResponseNotificationToCustomer,
  setupCustomerNotificationWatcher,
  sendOrderConfirmationToRestaurant
};

export default notificationService;