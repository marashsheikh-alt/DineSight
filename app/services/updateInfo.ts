import { getFirestore, doc, updateDoc, setDoc, getDoc } from 'firebase/firestore';
import { uploadImageToCloudinary } from './postService'; // Assuming this function is already available for image upload

const db = getFirestore();

// Define the type for the updated data to ensure we expect the correct fields
interface UpdatedRestaurantData {
  profileImageUri: string | null;
  coverImageUri: string | null;
  name: string;
  bio: string;
  location: string;
  contactNumber: string;
}

// Update Restaurant Profile in Firestore
export const updateRestaurantProfile = async (
  userName: string,  // Explicitly type userName as string
  updatedData: UpdatedRestaurantData  // Type the updatedData parameter
) => {
  const { profileImageUri, coverImageUri, name, bio, location, contactNumber } = updatedData;

  try {
    // Check if any fields have changed. If not, don't update them
    const updateData: { [key: string]: any } = {};

    // Only upload and update the profile picture if it's provided
    if (profileImageUri) {
      const profileImageUrl = await uploadImageToCloudinary(profileImageUri);
      updateData.profile_pic = profileImageUrl; // Add profile_pic to updateData if changed
    }

    // Only upload and update the cover picture if it's provided
    if (coverImageUri) {
      const coverImageUrl = await uploadImageToCloudinary(coverImageUri);
      updateData.cover_pic = coverImageUrl; // Add cover_pic to updateData if changed
    }

    // Map fields to Firestore field names
    // Only update name, bio, location, and contactNumber if they have changed
    if (name) updateData.fullName = name;
    if (bio) updateData.aboutUs = bio;
    if (location) updateData.location = location;
    if (contactNumber) updateData.contactNumber = contactNumber;

    // If no fields have changed, exit early and do not update the document
    if (Object.keys(updateData).length === 0) {
      console.log('No changes detected. Profile not updated.');
      return { success: false, message: 'No changes to update' };
    }

    // Reference to the restaurant document in Firestore
    const restaurantRef = doc(db, 'restaurants', userName);

    // Check if document exists
    const docSnap = await getDoc(restaurantRef);
    
    if (docSnap.exists()) {
      // Document exists, update it with only the changed fields
      await updateDoc(restaurantRef, updateData);
      console.log('Restaurant profile updated successfully');
    } else {
      // Document doesn't exist, create it
      // Try to get user email from users collection
      let userEmail = '';
      try {
        // Try to find user by userName in users collection
        // Note: This assumes userName matches the user's name in the users collection
        // You might need to adjust this based on your data structure
        const { collection, query, where, getDocs } = await import('firebase/firestore');
        const usersQuery = query(collection(db, 'users'), where('name', '==', userName));
        const usersSnapshot = await getDocs(usersQuery);
        if (!usersSnapshot.empty) {
          userEmail = usersSnapshot.docs[0].data().email || '';
        }
      } catch (err) {
        console.log('Could not fetch user email:', err);
      }

      // Create new document with all fields
      const newRestaurantData: { [key: string]: any } = {
        userName: userName,
        fullName: name || userName,
        email: userEmail,
        contactNumber: contactNumber || '',
        location: location || '',
        aboutUs: bio || '',
      };

      // Add profile and cover pics if they were uploaded
      if (updateData.profile_pic) {
        newRestaurantData.profile_pic = updateData.profile_pic;
      } else {
        newRestaurantData.profile_pic = '';
      }

      if (updateData.cover_pic) {
        newRestaurantData.cover_pic = updateData.cover_pic;
      } else {
        newRestaurantData.cover_pic = '';
      }

      await setDoc(restaurantRef, newRestaurantData);
      console.log('Restaurant profile created successfully');
    }

    return { success: true };
  } catch (error) {
    console.error('Error updating restaurant profile:', error);
    return { success: false, error };
  }
};

const updateInfoService = {
  updateRestaurantProfile
};

export default updateInfoService;