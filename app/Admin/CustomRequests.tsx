import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  SafeAreaView,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useUser } from '../context/UserContext';
import { db } from '../../firebaseConfig';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  doc, 
  updateDoc,
  deleteDoc,
  Timestamp, 
  onSnapshot,
  runTransaction,
  writeBatch
} from 'firebase/firestore';
import { CustomRequest } from '../services/customRequestService';
import AdminNavBar from '../components/AdminNavBar';
import { sendResponseNotificationToCustomer } from '../services/notificationService';
import logger from '../utils/logger';
import CountdownTimer from '../components/CountdownTimer';

export default function CustomRequests() {
  const { name } = useUser();
  const [requests, setRequests] = useState<CustomRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<CustomRequest | null>(null);
  const [responseModalVisible, setResponseModalVisible] = useState(false);
  const [price, setPrice] = useState('');
  const [preparationTime, setPreparationTime] = useState('');
  const [additionalNote, setAdditionalNote] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!name) {
      Alert.alert('Error', 'User not logged in');
      return;
    }

    setLoading(true);
    logger.log(`🔄 Setting up listener for custom meal requests: ${name}`);

    // Set up real-time listener for custom requests
    const requestsRef = collection(db, 'customRequests');
    const q = query(requestsRef, where('restaurantUserName', 'array-contains', name));
    
    const unsubscribe = onSnapshot(
      q, 
      (snapshot) => {
        const requestList: CustomRequest[] = [];
        logger.log(`🔄 Custom meal requests snapshot: ${snapshot.docs.length} documents`);
        
        snapshot.forEach((doc) => {
          const data = doc.data() as Omit<CustomRequest, 'id'>;
          
          // Skip requests where this restaurant has already rejected
          if (data.restaurants && 
              data.restaurants[name] && 
              data.restaurants[name].status === 'rejected') {
            return;
          }
          
          // Add the request to our list
          requestList.push({ id: doc.id, ...data });
        });
        
        // Sort by requested date (newest first)
        requestList.sort((a, b) => {
          const dateA = a.requestedAt?.toDate() || new Date();
          const dateB = b.requestedAt?.toDate() || new Date();
          return dateB.getTime() - dateA.getTime();
        });
        
        logger.log(`🔄 Displaying ${requestList.length} custom meal requests`);
        setRequests(requestList);
        setLoading(false);
      },
      (error) => {
        logger.error('Error fetching custom requests:', error);
        Alert.alert('Error', 'Failed to load custom requests');
        setLoading(false);
      }
    );
    
    // Clean up the listener on unmount
    return () => unsubscribe();
  }, [name]);

  const handleResponse = async (action: 'offer' | 'reject', requestItem: CustomRequest | null = null) => {
    // Use requestItem if provided, otherwise fall back to selectedRequest
    const requestToHandle = requestItem || selectedRequest;
    
    if (!requestToHandle || !name) {
      console.error('No selected request or user name found');
      Alert.alert('Error', 'Could not process request: Missing data');
      return;
    }
    
    try {
      // Store ID before async operations to ensure it's available for UI updates
      const requestId = requestToHandle.id;
      
      if (action === 'reject') {
        try {
          // First mark the request as rejected in the database
          const requestRef = doc(db, 'customRequests', requestId);
          
          // Update the request to mark it as rejected
          await updateDoc(requestRef, {
            [`restaurants.${name}.status`]: 'rejected',
            status: 'cancelled',  // Update the overall status
            updatedAt: Timestamp.now()
          });
          
          // Then delete the document (optional - you can keep it marked as rejected instead)
          await deleteDoc(requestRef);
          
          // Update local state immediately to remove from UI
          setRequests(prevRequests => {
            const filtered = prevRequests.filter(request => request.id !== requestId);
            return filtered;
          });
          
          // Reset UI state
          setSelectedRequest(null);
          setResponseModalVisible(false);
          setPrice('');
          setPreparationTime('');
          setAdditionalNote('');
          
          Alert.alert(
            'Success', 
            'Request has been declined and removed'
          );
        } catch (deleteError) {
          console.error(`Failed to decline request: ${deleteError}`);
          Alert.alert('Error', 'Failed to decline the request. Please try again.');
        }
      } else {
        // Handle offering case
        const requestRef = doc(db, 'customRequests', requestId);
        
        // Create updates object based on action
        let updates: any = {
          [`restaurants.${name}.status`]: 'offered',
          updatedAt: Timestamp.now()
        };
        
        // Add additional fields if offering
        updates[`restaurants.${name}.offeredAt`] = Timestamp.now();
        updates[`restaurants.${name}.price`] = Number(price);
        updates[`restaurants.${name}.preparationTime`] = Number(preparationTime);
        
        if (additionalNote.trim()) {
          updates[`restaurants.${name}.additionalNote`] = additionalNote.trim();
        }
        
        await updateDoc(requestRef, updates);
        
        // Close modal and reset fields
        setResponseModalVisible(false);
        setSelectedRequest(null);
        setPrice('');
        setPreparationTime('');
        setAdditionalNote('');
        
        Alert.alert(
          'Success', 
          'Your offer has been sent to the customer'
        );
      }
    } catch (error) {
      console.error('Error handling request:', error);
      Alert.alert('Error', 'Failed to process the request');
    }
  };

  const handleProcessed = async (requestId: string) => {
    try {
      const requestRef = doc(db, 'customRequests', requestId);
      await deleteDoc(requestRef);
      setRequests(prevRequests => prevRequests.filter(r => r.id !== requestId));
    } catch (error) {
      console.error('Error processing order:', error);
      Alert.alert('Error', 'Failed to process the order.');
    }
  };

  const renderStatus = (request: CustomRequest) => {
    if (!name) return <Text>Error</Text>;
    
    const restaurantStatus = request.restaurants[name]?.status;
    
    switch (restaurantStatus) {
      case 'pending':
        return <Text style={styles.statusPending}>Pending Response</Text>;
      case 'offered':
        return <Text style={styles.statusOffered}>Offer Sent</Text>;
      case 'accepted':
        return <Text style={styles.statusAccepted}>Accepted</Text>;
      case 'rejected':
        return <Text style={styles.statusRejected}>Rejected</Text>;
      default:
        return <Text>Unknown</Text>;
    }
  };

  const renderRequestItem = ({ item }: { item: CustomRequest }) => {
    // Only show action buttons if the restaurant status is pending
    const restaurantStatus = name ? item.restaurants[name]?.status : null;
    const canRespond = name && restaurantStatus === 'pending';
    
    return (
      <View style={styles.requestCard}>
        <View style={styles.requestHeader}>
          <Image 
            source={{ uri: item.mealThumbnail }} 
            style={styles.mealImage} 
            defaultSource={require('../../assets/placeholder.png')}
          />
          <View style={styles.requestInfo}>
            <Text style={styles.mealName}>{item.mealName}</Text>
            <Text style={styles.customerName}>
              Requested by: {item.customerUserName}
            </Text>
            <Text style={styles.requestDate}>
              {item.requestedAt ? new Date(item.requestedAt.toDate()).toLocaleString() : 'Unknown date'}
            </Text>
            {renderStatus(item)}
          </View>
        </View>
        
        {canRespond && (
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.offerButton}
              onPress={() => {
                setSelectedRequest(item);
                setResponseModalVisible(true);
              }}
            >
              <Text style={styles.buttonText}>Make Offer</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.rejectButton}
              onPress={() => {
                // First set the selected request
                setSelectedRequest(item);
                
                // Wait a moment to ensure state is updated before showing alert
                setTimeout(() => {
                  Alert.alert(
                    'Reject Request',
                    'Are you sure you want to reject this request?',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { 
                        text: 'Reject', 
                        style: 'destructive',
                        onPress: () => {
                          handleResponse('reject', item);
                        }
                      }
                    ]
                  );
                }, 300);
              }}
            >
              <Text style={styles.buttonText}>Decline</Text>
            </TouchableOpacity>
          </View>
        )}

        {name && restaurantStatus === 'accepted' && (
          <View style={styles.confirmedContainer}>
            <Text style={styles.confirmedText}>
              Order Confirmed! The customer has accepted your offer.
            </Text>
            <View style={styles.detailsContainer}>
              {item.restaurants && name && item.restaurants[name] && (
                <>
                  <Text style={styles.detailText}>
                    Your Price: ${item.restaurants[name].price}
                  </Text>
                  <Text style={styles.detailText}>
                    Preparation Time: {item.restaurants[name].preparationTime} minutes
                  </Text>
                  {item.restaurants[name].additionalNote && (
                    <Text style={styles.detailText}>
                      Your Note: {item.restaurants[name].additionalNote}
                    </Text>
                  )}
                </>
              )}
            </View>
            <CountdownTimer
              acceptedAt={item.restaurants[name]!.acceptedAt!}
              preparationTime={item.restaurants[name]!.preparationTime!}
              onProcessed={() => handleProcessed(item.id)}
            />
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header with Logo & App Name */}
      <View style={styles.header}>
        <FontAwesome5 name="utensils" size={24} color="#32B768" />
        <Text style={styles.headerText}>{name}</Text>
      </View>

      {/* Title Bar */}
      <View style={styles.titleBar}>
        <Text style={styles.titleText}>Custom Meal Requests</Text>
      </View>

      {/* Main content area with adjusted padding */}
      <View style={styles.contentContainer}>
        {loading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color="#32B768" />
            <Text style={styles.loadingText}>Loading requests...</Text>
          </View>
        ) : requests.length === 0 ? (
          <View style={styles.emptyContainer}>
            <FontAwesome5 name="utensils" size={64} color="#CCCCCC" />
            <Text style={styles.emptyText}>No custom meal requests yet</Text>
            <Text style={styles.emptySubtext}>When customers request custom meals, they'll appear here</Text>
          </View>
        ) : (
          <FlatList
            data={requests}
            renderItem={renderRequestItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.requestsList}
          />
        )}
      </View>

      {/* Response Modal */}
      <Modal
        visible={responseModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setResponseModalVisible(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{flex: 1}}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>
                  Make an Offer for {selectedRequest?.mealName}
                </Text>
                
                <Text style={styles.inputLabel}>Price (in $)</Text>
                <TextInput
                  style={styles.input}
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="numeric"
                  placeholder="Enter price"
                  placeholderTextColor="#000"
                />
                
                <Text style={styles.inputLabel}>Preparation Time (in minutes)</Text>
                <TextInput
                  style={styles.input}
                  value={preparationTime}
                  onChangeText={setPreparationTime}
                  keyboardType="numeric"
                  placeholder="Enter preparation time"
                  placeholderTextColor="#000"
                />
                
                <Text style={styles.inputLabel}>Additional Notes (optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={additionalNote}
                  onChangeText={setAdditionalNote}
                  placeholder="Enter any additional notes"
                  placeholderTextColor="#000"
                  multiline
                />
                
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => setResponseModalVisible(false)}
                  >
                    <Text style={styles.buttonText}>Cancel</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.submitButton}
                    onPress={() => handleResponse('offer')}
                    disabled={!price || !preparationTime}
                  >
                    <Text style={styles.buttonText}>Submit Offer</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
      
      {/* Add AdminNavBar at the bottom */}
      <AdminNavBar clearNotificationsOnCustomRequestsOpen />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    marginTop: 50,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    backgroundColor: "#fff",
  },
  headerText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#32B768",
    marginLeft: 8,
  },
  titleBar: {
    backgroundColor: "#e9f5f0",
    paddingVertical: 10,
    alignItems: "center",
  },
  titleText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  contentContainer: {
    flex: 1,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 16,
    color: "#333",
  },
  emptySubtext: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginTop: 8,
  },
  requestsList: {
    padding: 16,
    paddingBottom: 120,
  },
  requestCard: {
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  requestHeader: {
    flexDirection: 'row',
  },
  mealImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 16,
  },
  requestInfo: {
    flex: 1,
  },
  mealName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  customerName: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 4,
  },
  requestDate: {
    fontSize: 12,
    color: '#999999',
    marginBottom: 8,
  },
  statusPending: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#F59E0B',
  },
  statusOffered: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#3B82F6',
  },
  statusAccepted: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#10B981',
  },
  statusRejected: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#EF4444',
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 16,
    justifyContent: 'space-between',
  },
  offerButton: {
    flex: 1,
    backgroundColor: '#32B768',
    padding: 12,
    borderRadius: 8,
    marginRight: 8,
    alignItems: 'center',
  },
  rejectButton: {
    flex: 1,
    backgroundColor: '#EF4444',
    padding: 12,
    borderRadius: 8,
    marginLeft: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    width: '100%',
    maxWidth: 500,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#666666',
  },
  input: {
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
    color: '#000',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#999999',
    padding: 12,
    borderRadius: 8,
    marginRight: 8,
    alignItems: 'center',
  },
  submitButton: {
    flex: 1,
    backgroundColor: '#32B768',
    padding: 12,
    borderRadius: 8,
    marginLeft: 8,
    alignItems: 'center',
  },
  confirmedContainer: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f0fdf4',
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  confirmedText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
    marginBottom: 8,
  },
  detailsContainer: {
    marginTop: 4,
  },
  detailText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
}); 