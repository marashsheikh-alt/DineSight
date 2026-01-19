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
  SafeAreaView,
  Platform,
  StatusBar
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
import BottomNavigationBar from '../components/BottomNavBar';
import { sendOrderConfirmationToRestaurant } from '../services/notificationService';
import CountdownTimer from '../components/CountdownTimer';

export default function OrderHistory() {
  const { userName } = useUser();
  const [requests, setRequests] = useState<CustomRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<CustomRequest | null>(null);
  const [offerModalVisible, setOfferModalVisible] = useState(false);
  const [offerings, setOfferings] = useState<{[restaurantUserName: string]: any}>();
  const router = useRouter();

  // Handler to mark an order as processed and remove it
  const handleProcessed = async (requestId: string) => {
    try {
      const requestRef = doc(db, 'customRequests', requestId);
      await deleteDoc(requestRef);
      setRequests(prev => prev.filter(r => r.id !== requestId));
    } catch (error) {
      console.error('Error processing order:', error);
      Alert.alert('Error', 'Failed to process the order.');
    }
  };

  useEffect(() => {
    if (!userName) {
      Alert.alert('Error', 'User not logged in');
      return;
    }

    setLoading(true);
    console.log(`🔄 Setting up listener for custom meal requests for customer: ${userName}`);

    // Set up real-time listener for custom requests made by this customer
    const requestsRef = collection(db, 'customRequests');
    const q = query(requestsRef, where('customerUserName', '==', userName));
    
    const unsubscribe = onSnapshot(
      q, 
      (snapshot) => {
        const requestList: CustomRequest[] = [];
        console.log(`🔄 Custom meal requests snapshot: ${snapshot.docs.length} documents`);
        
        snapshot.forEach((doc) => {
          const data = doc.data() as Omit<CustomRequest, 'id'>;
          requestList.push({ id: doc.id, ...data });
        });
        
        // Sort by requested date (newest first)
        requestList.sort((a, b) => {
          const dateA = a.requestedAt?.toDate() || new Date();
          const dateB = b.requestedAt?.toDate() || new Date();
          return dateB.getTime() - dateA.getTime();
        });
        
        console.log(`🔄 Displaying ${requestList.length} custom meal requests`);
        setRequests(requestList);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching custom requests:', error);
        Alert.alert('Error', 'Failed to load custom requests');
        setLoading(false);
      }
    );
    
    // Clean up the listener on unmount
    return () => unsubscribe();
  }, [userName]);

  const viewOffers = (request: CustomRequest) => {
    setSelectedRequest(request);
    setOfferings(request.restaurants);
    setOfferModalVisible(true);
  };

  const confirmOffer = async (requestId: string, restaurantUserName: string) => {
    if (!userName || !selectedRequest) {
      Alert.alert('Error', 'Missing information');
      return;
    }

    try {
      const batch = writeBatch(db);
      const requestRef = doc(db, 'customRequests', requestId);

      // First update the specific request to mark it as accepted
      await updateDoc(requestRef, {
        [`restaurants.${restaurantUserName}.status`]: 'accepted',
        [`restaurants.${restaurantUserName}.acceptedAt`]: Timestamp.now(),
        status: 'accepted',
        selectedRestaurantId: restaurantUserName,
        updatedAt: Timestamp.now()
      });

      // Get all restaurants from this request
      const restaurantNames = Object.keys(selectedRequest.restaurants || {});
      
      // Delete all other offers (except the confirmed one)
      for (const restaurant of restaurantNames) {
        // Skip the confirmed restaurant
        if (restaurant === restaurantUserName) continue;
        
        // Delete the offer from the restaurant's perspective
        batch.update(requestRef, {
          [`restaurants.${restaurant}`]: null
        });
      }

      // Commit all the deletions
      await batch.commit();

      // Send notification to the selected restaurant
      await sendOrderConfirmationToRestaurant(
        requestId,
        selectedRequest.mealName,
        userName,
        restaurantUserName
      );

      // Close modal and update UI
      setOfferModalVisible(false);
      
      // Update local state to reflect the changes
      setRequests(prevRequests => {
        return prevRequests.map(req => {
          if (req.id === requestId) {
            // Create updated request with confirmed offer
            const updatedRequest = { ...req };
            updatedRequest.status = 'accepted';
            updatedRequest.selectedRestaurantId = restaurantUserName;
            
            // Update the specific restaurant's status
            if (updatedRequest.restaurants && updatedRequest.restaurants[restaurantUserName]) {
              updatedRequest.restaurants[restaurantUserName].status = 'accepted';
              updatedRequest.restaurants[restaurantUserName].acceptedAt = Timestamp.now();
            }
            
            // Remove all other restaurant offers
            if (updatedRequest.restaurants) {
              Object.keys(updatedRequest.restaurants).forEach(restName => {
                if (restName !== restaurantUserName) {
                  delete updatedRequest.restaurants[restName];
                }
              });
            }
            
            return updatedRequest;
          }
          return req;
        });
      });

      Alert.alert('Success', 'Your order has been confirmed! The restaurant will prepare your meal.');
    } catch (error) {
      console.error('Error confirming offer:', error);
      Alert.alert('Error', 'Failed to confirm the offer. Please try again.');
    }
  };

  const getOfferCount = (request: CustomRequest) => {
    if (!request.restaurants) return 0;
    
    // Count restaurants with 'offered' status
    return Object.values(request.restaurants).filter(
      restaurant => restaurant.status === 'offered'
    ).length;
  };

  const renderStatus = (request: CustomRequest) => {
    const offerCount = getOfferCount(request);
    
    switch (request.status) {
      case 'pending':
        if (offerCount > 0) {
          return (
            <View style={styles.statusContainer}>
              <Text style={styles.statusOffered}>
                {`${offerCount} Offer${offerCount !== 1 ? 's' : ''} Available`}
              </Text>
            </View>
          );
        }
        return <Text style={styles.statusPending}>Waiting for restaurants</Text>;
      case 'accepted':
        const restaurantName = request.selectedRestaurantId || 'Restaurant';
        return <Text style={styles.statusAccepted}>Confirmed with {restaurantName}</Text>;
      case 'cancelled':
        return <Text style={styles.statusRejected}>Cancelled</Text>;
      default:
        return <Text>Unknown Status</Text>;
    }
  };

  const renderRequestItem = ({ item }: { item: CustomRequest }) => {
    const offerCount = getOfferCount(item);
    const canViewOffers = offerCount > 0;
    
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
            <Text style={styles.requestDate}>
              {item.requestedAt ? new Date(item.requestedAt.toDate()).toLocaleString() : 'Unknown date'}
            </Text>
            {renderStatus(item)}
          </View>
        </View>
        
        {canViewOffers && item.status === 'pending' && (
          <TouchableOpacity 
            style={styles.viewOffersButton}
            onPress={() => viewOffers(item)}
          >
            <Text style={styles.buttonText}>View {offerCount} Offers</Text>
          </TouchableOpacity>
        )}
        
        {item.status === 'accepted' && (
          <View style={styles.confirmedContainer}>
            <Text style={styles.confirmedText}>
              Your order has been confirmed!
            </Text>
            {item.restaurants && item.selectedRestaurantId && (
              <View style={styles.detailsContainer}>
                <Text style={styles.detailText}>
                  Price: ${item.restaurants[item.selectedRestaurantId]?.price}
                </Text>
                <Text style={styles.detailText}>
                  Preparation Time: {item.restaurants[item.selectedRestaurantId]?.preparationTime} minutes
                </Text>
                {item.restaurants[item.selectedRestaurantId]?.additionalNote && (
                  <Text style={styles.detailText}>
                    Note: {item.restaurants[item.selectedRestaurantId]?.additionalNote}
                  </Text>
                )}
              </View>
            )}
            {/* Countdown until preparation time ends, then allow marking processed */}
            <CountdownTimer
              acceptedAt={item.restaurants![item.selectedRestaurantId!]!.acceptedAt!}
              preparationTime={item.restaurants![item.selectedRestaurantId!]!.preparationTime!}
              onProcessed={() => handleProcessed(item.id)}
            />
          </View>
        )}
      </View>
    );
  };

  const renderOfferItem = ({ item }: { item: [string, any] }) => {
    const [restaurantName, offerDetails] = item;
    
    // Skip if the restaurant's offer status isn't "offered"
    if (offerDetails.status !== 'offered') return null;
    
    return (
      <View style={styles.offerCard}>
        <View style={styles.offerHeader}>
          <Text style={styles.restaurantName}>{restaurantName}</Text>
          <Text style={styles.offerTime}>
            {offerDetails.offeredAt 
              ? new Date(offerDetails.offeredAt.toDate()).toLocaleString() 
              : 'Recent offer'}
          </Text>
        </View>
        
        <View style={styles.offerDetails}>
          <View style={styles.offerDetail}>
            <Ionicons name="cash-outline" size={18} color="#666" />
            <Text style={styles.offerText}>Price: ${offerDetails.price}</Text>
          </View>
          
          <View style={styles.offerDetail}>
            <Ionicons name="time-outline" size={18} color="#666" />
            <Text style={styles.offerText}>
              Preparation Time: {offerDetails.preparationTime} minutes
            </Text>
          </View>
          
          {offerDetails.additionalNote && (
            <View style={styles.offerDetail}>
              <Ionicons name="document-text-outline" size={18} color="#666" />
              <Text style={styles.offerText}>Note: {offerDetails.additionalNote}</Text>
            </View>
          )}
        </View>
        
        <TouchableOpacity 
          style={styles.confirmButton}
          onPress={() => {
            Alert.alert(
              'Confirm Order',
              `Are you sure you want to confirm this order with ${restaurantName}? This will remove all other offers.`,
              [
                { text: 'Cancel', style: 'cancel' },
                { 
                  text: 'Confirm', 
                  onPress: () => selectedRequest && confirmOffer(selectedRequest.id, restaurantName)
                }
              ]
            );
          }}
        >
          <Text style={styles.confirmButtonText}>Confirm Order</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with Logo & App Name */}
      <View style={styles.header}>
        <FontAwesome5 name="utensils" size={24} color="#32B768" />
        <Text style={styles.headerText}>DineSight</Text>
      </View>

      {/* Title Bar */}
      <View style={styles.titleBar}>
        <Text style={styles.titleText}>Your Order History</Text>
      </View>

      {/* Main content area */}
      <View style={styles.contentContainer}>
        {loading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color="#32B768" />
            <Text style={styles.loadingText}>Loading orders...</Text>
          </View>
        ) : requests.length === 0 ? (
          <View style={styles.emptyContainer}>
            <FontAwesome5 name="clipboard-list" size={64} color="#CCCCCC" />
            <Text style={styles.emptyText}>No orders yet</Text>
            <Text style={styles.emptySubtext}>Your custom meal requests will appear here</Text>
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

      {/* Offers Modal */}
      <Modal
        visible={offerModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setOfferModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Available Offers for {selectedRequest?.mealName}
              </Text>
              <TouchableOpacity onPress={() => setOfferModalVisible(false)}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            
            {offerings && Object.entries(offerings).length > 0 ? (
              <FlatList
                data={Object.entries(offerings)}
                renderItem={renderOfferItem}
                keyExtractor={([key]) => key}
                contentContainerStyle={styles.offersList}
              />
            ) : (
              <View style={styles.emptyOffersContainer}>
                <Text style={styles.emptyOffersText}>No offers available</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
      
      {/* Bottom Navigation Bar */}
      <BottomNavigationBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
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
    paddingBottom: 80, // Space for bottom navigation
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
  requestDate: {
    fontSize: 12,
    color: '#999999',
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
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
  viewOffersButton: {
    backgroundColor: '#3B82F6',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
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
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  offersList: {
    paddingBottom: 16,
  },
  offerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  offerHeader: {
    marginBottom: 12,
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  offerTime: {
    fontSize: 12,
    color: '#999',
  },
  offerDetails: {
    marginBottom: 16,
  },
  offerDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  offerText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  confirmButton: {
    backgroundColor: '#32B768',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  emptyOffersContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyOffersText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
}); 