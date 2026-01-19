import { useEffect } from 'react'
import { tokenCache } from "../cache"
import { ClerkProvider, ClerkLoaded } from '@clerk/clerk-expo'
import { Slot, useRouter } from 'expo-router'
import { UserProvider, useUser } from "./context/UserContext";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StyleSheet, View, Text, StatusBar, Platform } from 'react-native';
import { setupNotificationListeners, setupNotificationWatcher } from './services/notificationService'
import AuthGuard from './components/AuthGuard';
import logger from './utils/logger'

function NotificationWatcherSetup() {
  const { name } = useUser();
  useEffect(() => {
    if (!name) return;
    const unsubscribe = setupNotificationWatcher(name);
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [name]);
  return null;
}

export default function RootLayout() {
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!
  const router = useRouter()

  // Set up notification listeners
  useEffect(() => {
    // Setup notification listeners that will handle navigation when notifications are tapped
    const cleanupListeners = setupNotificationListeners((notificationData) => {
      // Handle notification tap - navigate to appropriate screen based on data
      logger.debug('Notification tapped with data:', notificationData)
      
      try {
        if (notificationData?.screen && typeof notificationData.screen === 'string') {
        // Navigate to the screen specified in the notification
        router.push(notificationData.screen)
        }
      } catch (error) {
        console.error('Error navigating from notification:', error)
      }
    })
    
    // Clean up listeners on unmount
    return cleanupListeners
  }, [router])

  if (!publishableKey) {
    console.error('EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is missing! App will not work without it.')
    // Don't throw - show a user-friendly error instead
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>Configuration Error</Text>
        <Text style={{ textAlign: 'center' }}>Missing Clerk authentication key. Please contact support.</Text>
      </View>
    )
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <StatusBar 
          barStyle="dark-content" 
          backgroundColor="#ffffff"
          translucent={false}
        />
        <ClerkProvider tokenCache={tokenCache} publishableKey={publishableKey}>
          <ClerkLoaded>
            <UserProvider>
              <AuthGuard>
                <NotificationWatcherSetup />
                <Slot screenOptions={{ headerShown: false }}/>
              </AuthGuard>
            </UserProvider>
          </ClerkLoaded>
        </ClerkProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  }
});
