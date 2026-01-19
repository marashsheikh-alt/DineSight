import { db } from '../../firebaseConfig';
import { collection, addDoc, Timestamp, serverTimestamp, DocumentReference } from 'firebase/firestore';
import { sendRequestNotificationToRestaurants } from './notificationService';
import { sendLocalNotification } from './notificationService';

export interface CustomRequest {
  id: string;               // Firestore auto-ID
  mealId: string;           // ID from MealDB API
  mealName: string;         // Denormalized for quick UI
  mealThumbnail: string;    // Denormalized
  customerUserName: string;     // Denormalized
  requestedAt: Timestamp;   // serverTimestamp()
  updatedAt: Timestamp;     // serverTimestamp() on every change
  status: 'pending' | 'accepted' | 'cancelled';
  restaurantUserName: string[];  // array-contains for queries
  selectedRestaurantId?: string;
  restaurants: {            // per-restaurant state
    [restaurantUserName: string]: {
      status: 'pending' | 'offered' | 'accepted' | 'rejected';
      offeredAt?: Timestamp;
      price?: number;
      preparationTime?: number;
      additionalNote?: string;
      acceptedAt?: Timestamp;
    }
  };
}

interface CreateCustomRequestParams {
  mealId: string;
  mealName: string;
  mealThumbnail: string;
  customerUserName: string;
  restaurantUserNames: string[];
}

export const createCustomRequest = async (params: CreateCustomRequestParams): Promise<string> => {
  try {
    const { mealId, mealName, mealThumbnail, customerUserName, restaurantUserNames } = params;
    
    // Initialize restaurant status objects
    const restaurants: Record<string, { status: 'pending' | 'offered' | 'accepted' | 'rejected' }> = {};
    
    // Set initial 'pending' status for each restaurant
    restaurantUserNames.forEach(restaurantUserName => {
      restaurants[restaurantUserName] = {
        status: 'pending'
      };
    });
    
    // Create the request document
    const requestData = {
      mealId,
      mealName,
      mealThumbnail,
      customerUserName,
      requestedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      status: 'pending',
      restaurantUserName: restaurantUserNames,
      restaurants
    };
    
    // Add to Firestore
    const docRef = await addDoc(collection(db, 'customRequests'), requestData);
    
    // Send notifications to all selected restaurants
    try {
      await sendRequestNotificationToRestaurants(
        docRef.id,
        mealName,
        customerUserName,
        restaurantUserNames
      );
    } catch (notificationError) {
      console.error('Error sending notifications:', notificationError);
      // Continue with the request creation even if notifications fail
    }
    
    return docRef.id;
  } catch (error) {
    console.error('Error creating custom request:', error);
    throw error;
  }
};

const customRequestService = {
  createCustomRequest
};

export default customRequestService; 