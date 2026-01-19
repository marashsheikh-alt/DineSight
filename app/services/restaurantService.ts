import { collection, getDoc, doc, getDocs } from "firebase/firestore";
import { db } from "../../firebaseConfig"; 

export interface Restaurant {
  id: string;
  fullName: string;
  aboutUs: string;
  contactNumber: string;
  email: string;
  location: string;
  profile_pic: string;
  cover_pic: string;
  userName: string;
}

export const fetchRestaurants = async (): Promise<Restaurant[]> => {
  try {
    const restaurantsCollection = collection(db, "restaurants");
    const snapshot = await getDocs(restaurantsCollection);
    const restaurants: Restaurant[] = snapshot.docs.map((doc) => ({
      ...(doc.data() as Restaurant),
      id:doc.id,
      userName: doc.id,
    }));
    return restaurants;
  } catch (error) {
    console.error("Error fetching restaurants:", error);
    return [];
  }
};


export const fetchRestaurantByUsername = async (username: string): Promise<Restaurant | null> => {
    try {
      // Directly reference the restaurant document using the username as the document ID
      const restaurantRef = doc(db, "restaurants", username);
      const restaurantSnap = await getDoc(restaurantRef);
      
      if (restaurantSnap.exists()) {
        // Return the restaurant data with the document ID included
        return {
          ...(restaurantSnap.data() as Restaurant),
        };
      } else {
        console.log("No restaurant found for username:", username);
        return null;
      }
    } catch (error) {
      console.error("Error fetching restaurant by username:", error);
      return null;
    }
  };

const restaurantService = {
  fetchRestaurants,
  fetchRestaurantByUsername
};

export default restaurantService;
