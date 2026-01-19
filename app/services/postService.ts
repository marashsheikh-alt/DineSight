import { db } from '../../firebaseConfig';
import { collection, addDoc, getDocs, query, orderBy, Timestamp } from 'firebase/firestore';

// Cloudinary Configuration
const CLOUDINARY_UPLOAD_URL = 'https://api.cloudinary.com/v1_1/dwf9wkqid/image/upload';
const CLOUDINARY_PRESET = 'PostMedia'; 
const TIMEOUT = 30000;
export type Post = {
    id: string;
    fullName?: string;
    userName: string;
    content: string;
    images: string[];  // Now required
    location?: string;
    mentions?: string[];
    price?: string;
    timestamp: Date;
    restaurantTag: string;
  }; 

  export const uploadImageToCloudinary = async (imageUri: string) => {
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: imageUri,
        type: 'image/jpeg', 
        name: `post_${Date.now()}.jpg`,
      } as any);
      formData.append('upload_preset', CLOUDINARY_PRESET);
  
      // Create an AbortController to handle the timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT);
  
      // Perform the fetch with timeout handling
      const response = await fetch(CLOUDINARY_UPLOAD_URL, {
        method: 'POST',
        body: formData,
        signal: controller.signal, // Use the signal to abort if timeout occurs
      });
  
      // Clear the timeout once the request is completed
      clearTimeout(timeoutId);
  
      // Check if the response is OK
      if (!response.ok) {
        throw new Error('Failed to upload image to Cloudinary');
      }
  
      const data = await response.json();
      
      if (!data.secure_url) throw new Error('Failed to upload image');
      
      return data.secure_url;  // Return the Cloudinary image URL
    } catch (error) {
      console.error('Cloudinary Upload Error:', error);
      throw error;
    }
  };
export const addPost = async (post: Omit<Post, 'id' | 'images'>, images: any[]) => {
    try {
        const imageUrls = await Promise.all(images.map(img => uploadImageToCloudinary(img.uri)));

        const docRef = await addDoc(collection(db, 'posts'), {
            ...post,
            images: imageUrls,
            timestamp: Timestamp.now(),
        });

        return docRef.id;
    } catch (error) {
        console.error('Error adding post:', error);
        throw error;
    }
};

export const getPosts = async () => {
    try {
        const q = query(collection(db, 'posts'), orderBy('timestamp', 'desc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            // Convert Firestore Timestamp to Date
            let timestamp: Date;
            if (data.timestamp) {
                if (data.timestamp.toDate) {
                    // Firestore Timestamp object
                    timestamp = data.timestamp.toDate();
                } else if (data.timestamp instanceof Date) {
                    // Already a Date object
                    timestamp = data.timestamp;
                } else if (data.timestamp.seconds) {
                    // Timestamp with seconds property
                    timestamp = new Date(data.timestamp.seconds * 1000);
                } else {
                    // Try to parse as Date
                    timestamp = new Date(data.timestamp);
                }
            } else {
                timestamp = new Date();
            }
            
            return {
            id: doc.id,
                ...data,
                timestamp
            } as Post;
        });
    } catch (error) {
        console.error('Error getting posts:', error);
        throw error;
    }
};

const postService = {
  uploadImageToCloudinary,
  addPost,
  getPosts
};

export default postService;
