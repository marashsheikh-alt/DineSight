import { collection, doc, getDoc, setDoc, query, where, getDocs } from "firebase/firestore";
import { db } from "../../firebaseConfig";

export interface Restaurant {
  aboutUs: string;
  contactNumber: string;
  coverPic: string;
  email: string;
  fullName: string;
  location: string;
  profilePic: string;
  userName: string;
}

export const getRestaurantDetails = async (restaurantId: string): Promise<Restaurant | null> => {
  try {
    if (!restaurantId) {
      console.error("getRestaurantDetails: restaurantId is required");
      return null;
    }

    const restaurantRef = doc(collection(db, "restaurants"), restaurantId);
    const docSnap = await getDoc(restaurantRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        aboutUs: data.aboutUs || "",
        contactNumber: data.contactNumber || "",
        coverPic: data.cover_pic || "",
        email: data.email || "",
        fullName: data.fullName || restaurantId,
        location: data.location || "",
        profilePic: data.profile_pic || "",
        userName: data.userName || restaurantId,
      };
    } else {
      // Document doesn't exist - try to create it automatically
      console.log(`Restaurant document not found for ID: ${restaurantId}, attempting to create...`);
      
      try {
        // Try to get user email from users collection
        let userEmail = '';
        let clerkUserId = '';
        
        // Search for user by name in users collection
        const usersQuery = query(collection(db, "users"), where("name", "==", restaurantId));
        const usersSnapshot = await getDocs(usersQuery);
        
        if (!usersSnapshot.empty) {
          const userData = usersSnapshot.docs[0].data();
          userEmail = userData.email || '';
          clerkUserId = usersSnapshot.docs[0].id;
        }

        // Create the restaurant document with default values
        const defaultRestaurantData = {
          userName: restaurantId,
          fullName: restaurantId,
          email: userEmail,
          contactNumber: "",
          location: "",
          aboutUs: "",
          profile_pic: "",
          cover_pic: "",
          createdAt: new Date().toISOString(),
        };

        await setDoc(restaurantRef, defaultRestaurantData);
        console.log(`✅ Created restaurant document for: ${restaurantId}`);

        // Return the newly created document data
        return {
          aboutUs: "",
          contactNumber: "",
          coverPic: "",
          email: userEmail,
          fullName: restaurantId,
          location: "",
          profilePic: "",
          userName: restaurantId,
        };
      } catch (createError) {
        console.error("Error creating restaurant document:", createError);
        // Return a default restaurant object so the UI can still work
        return {
          aboutUs: "",
          contactNumber: "",
          coverPic: "",
          email: "",
          fullName: restaurantId,
          location: "",
          profilePic: "",
          userName: restaurantId,
        };
      }
    }
  } catch (error) {
    console.error("Error fetching restaurant details:", error);
    console.error("Restaurant ID used:", restaurantId);
    return null;
  }
};

const resProfileService = {
  getRestaurantDetails
};

export default resProfileService;