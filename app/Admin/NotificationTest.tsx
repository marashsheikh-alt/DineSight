import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView, 
  Platform,
  StatusBar,
  ScrollView
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../context/UserContext';
import { 
  checkNotificationsSetup, 
  testSendLocalNotification, 
  refreshPushToken 
} from '../services/testNotifications';
import { db } from '../../firebaseConfig';
import { collection, query, where, getDocs } from 'firebase/firestore';

export default function NotificationTest() {
  const { name } = useUser();
  const router = useRouter();
  const [userInfo, setUserInfo] = useState({
    id: '',
    email: '',
    pushToken: '',
  });
  
  // Fetch user info on component mount
  useEffect(() => {
    if (!name) return;
    
    const fetchUserInfo = async () => {
      try {
        // Find user by name
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('name', '==', name));
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
          console.error('User not found in database');
          return;
        }
        
        // Get user data
        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data();
        
        setUserInfo({
          id: userDoc.id,
          email: userData.email || 'No email',
          pushToken: userData.pushToken || 'No token',
        });
      } catch (error) {
        console.error('Error fetching user info:', error);
      }
    };
    
    fetchUserInfo();
  }, [name]);
  
  // Run diagnostics
  const handleRunDiagnostics = async () => {
    await checkNotificationsSetup();
    
    // Refresh user info after diagnostics to show updated token
    if (name) {
      try {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('name', '==', name));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
          const userDoc = querySnapshot.docs[0];
          const userData = userDoc.data();
          
          setUserInfo(prev => ({
            ...prev,
            pushToken: userData.pushToken || 'No token',
          }));
        }
      } catch (error) {
        console.error('Error refreshing token info:', error);
      }
    }
  };
  
  // Send a test notification
  const handleSendTestNotification = async () => {
    await testSendLocalNotification();
  };
  
  // Refresh the token
  const handleRefreshToken = async () => {
    if (name) {
      await refreshPushToken(name);
      
      // Refresh user info after token refresh
      try {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('name', '==', name));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
          const userDoc = querySnapshot.docs[0];
          const userData = userDoc.data();
          
          setUserInfo(prev => ({
            ...prev,
            pushToken: userData.pushToken || 'No token',
          }));
        }
      } catch (error) {
        console.error('Error refreshing token info:', error);
      }
    }
  };
  
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#32B768" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Notification Test</Text>
        </View>
        
        <ScrollView style={styles.content}>
          {/* User Information Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>User Information</Text>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>User ID:</Text>
              <Text style={styles.infoValue}>{name || 'Not signed in'}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Email:</Text>
              <Text style={styles.infoValue}>{userInfo.email}</Text>
            </View>
          </View>
          
          {/* Push Token Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Push Token</Text>
            <Text style={styles.tokenText}>{userInfo.pushToken}</Text>
            <Text style={styles.infoText}>
              This token identifies your device. Your app is actively listening for new notification 
              records in the database for {name}. When a customer sends a custom meal request to you, 
              a notification record will be created in your collection, and your app will automatically 
              show a local notification on this device.
            </Text>
          </View>
          
          {/* How Notifications Work */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How Notifications Work</Text>
            <Text style={styles.infoText}>
              1. When a customer sends a request to your restaurant, it creates a notification record in the database.
            </Text>
            <Text style={styles.infoText}>
              2. Your app is constantly listening for new notification records.
            </Text>
            <Text style={styles.infoText}>
              3. When a new notification is detected, your app automatically shows a local notification.
            </Text>
            <Text style={styles.infoText}>
              4. The notification badge also updates to show the number of unread notifications.
            </Text>
          </View>
          
          {/* Action Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleRunDiagnostics}
            >
              <Ionicons name="analytics-outline" size={24} color="white" />
              <Text style={styles.buttonText}>Run Diagnostics</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleSendTestNotification}
            >
              <Ionicons name="notifications-outline" size={24} color="white" />
              <Text style={styles.buttonText}>Send Test Notification</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleRefreshToken}
            >
              <Ionicons name="refresh-outline" size={24} color="white" />
              <Text style={styles.buttonText}>Refresh Token</Text>
            </TouchableOpacity>
          </View>
          
          {/* Troubleshooting Guide */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Troubleshooting</Text>
            <View style={styles.troubleshootingList}>
              <Text style={styles.troubleshootingItem}>
                1. Make sure notifications are enabled in your device settings.
              </Text>
              <Text style={styles.troubleshootingItem}>
                2. Ensure you've granted notification permissions to the app.
              </Text>
              <Text style={styles.troubleshootingItem}>
                3. Check that you're using a physical device (not a simulator).
              </Text>
              <Text style={styles.troubleshootingItem}>
                4. Sign out and sign back in to refresh your notification token.
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    marginTop: Platform.OS === 'ios' ? 20 : 10,
  },
  backButton: {
    marginRight: 16,
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333333',
  },
  infoItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  infoLabel: {
    fontWeight: 'bold',
    width: 80,
    color: '#666666',
  },
  infoValue: {
    flex: 1,
    color: '#333333',
  },
  tokenText: {
    padding: 12,
    backgroundColor: '#EEEEEE',
    borderRadius: 8,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 14,
    color: '#333333',
  },
  buttonContainer: {
    marginBottom: 24,
  },
  actionButton: {
    backgroundColor: '#32B768',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    marginLeft: 12,
  },
  troubleshootingList: {
    backgroundColor: '#EEEEEE',
    borderRadius: 8,
    padding: 16,
  },
  troubleshootingItem: {
    marginBottom: 12,
    color: '#666666',
    lineHeight: 20,
  },
  infoText: {
    marginTop: 12,
    color: '#666666',
  },
}); 