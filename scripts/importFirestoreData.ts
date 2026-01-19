/**
 * Firestore Data Import Script
 * 
 * This script imports JSON data from firestore-data folder into Firestore.
 * 
 * Usage:
 * 1. Make sure your JSON files are in firestore-data/ folder
 * 2. Run: import { importFirestoreData } from './scripts/importFirestoreData'
 * 3. Or use the Admin screen to run it
 */

import { db } from '../firebaseConfig';
import { 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  Timestamp 
} from 'firebase/firestore';

// Import JSON data using require (works in React Native/Expo)
// These are optional - only used for admin import feature
let restaurantsData: any[] = [];
let usersData: any[] = [];
let postsData: any[] = [];
let customRequestsData: any[] = [];
let menusData: any[] = [];
let customersData: any[] = [];

// Try to load JSON files if they exist (optional)
try {
  restaurantsData = require('../firestore-data/restaurants.json');
} catch (e) {
  console.log('⚠️  firestore-data/restaurants.json not found - skipping');
}

try {
  usersData = require('../firestore-data/users.json');
} catch (e) {
  console.log('⚠️  firestore-data/users.json not found - skipping');
}

try {
  postsData = require('../firestore-data/posts.json');
} catch (e) {
  console.log('⚠️  firestore-data/posts.json not found - skipping');
}

try {
  customRequestsData = require('../firestore-data/customRequests.json');
} catch (e) {
  console.log('⚠️  firestore-data/customRequests.json not found - skipping');
}

try {
  menusData = require('../firestore-data/menus.json');
} catch (e) {
  console.log('⚠️  firestore-data/menus.json not found - skipping');
}

try {
  customersData = require('../firestore-data/customers.json');
} catch (e) {
  console.log('⚠️  firestore-data/customers.json not found - skipping');
}

/**
 * Convert Firestore timestamp object to Timestamp
 */
function convertTimestamp(timestampObj: any): Timestamp | null {
  if (!timestampObj) return null;
  
  if (timestampObj._seconds !== undefined) {
    return Timestamp.fromMillis(timestampObj._seconds * 1000 + (timestampObj._nanoseconds || 0) / 1000000);
  }
  
  if (timestampObj.seconds !== undefined) {
    return Timestamp.fromMillis(timestampObj.seconds * 1000 + (timestampObj.nanoseconds || 0) / 1000000);
  }
  
  // If it's already a string, try to parse it
  if (typeof timestampObj === 'string') {
    return Timestamp.fromDate(new Date(timestampObj));
  }
  
  return null;
}

/**
 * Import restaurants
 */
async function importRestaurants() {
  console.log('🍽️  Importing restaurants...');
  
  for (const restaurant of restaurantsData as any[]) {
    try {
      const restaurantId = restaurant.id || restaurant.userName || restaurant.name;
      if (!restaurantId) {
        console.log('⚠️  Skipping restaurant without ID:', restaurant);
        continue;
      }
      
      const restaurantRef = doc(collection(db, 'restaurants'), restaurantId);
      await setDoc(restaurantRef, {
        fullName: restaurant.fullName || restaurant.name,
        email: restaurant.email,
        contactNumber: restaurant.contactNumber,
        location: restaurant.location,
        aboutUs: restaurant.aboutUs,
        profile_pic: restaurant.profile_pic,
        cover_pic: restaurant.cover_pic,
        userName: restaurant.userName || restaurant.name || restaurantId,
      });
      console.log(`✅ Imported restaurant: ${restaurant.fullName || restaurant.name}`);
    } catch (error) {
      console.error(`❌ Error importing restaurant ${restaurant.id}:`, error);
    }
  }
}

/**
 * Import customers (as restaurants if they have restaurant data)
 */
async function importCustomers() {
  console.log('👤 Importing customers...');
  
  for (const customer of customersData as any[]) {
    try {
      // If customer has restaurant-like data, add to restaurants
      if (customer.aboutUs && customer.contactNumber) {
        const customerId = customer.id || customer.name;
        const restaurantRef = doc(collection(db, 'restaurants'), customerId);
        await setDoc(restaurantRef, {
          fullName: customer.fullName || customer.name,
          email: customer.email,
          contactNumber: customer.contactNumber,
          location: customer.location,
          aboutUs: customer.aboutUs,
          profile_pic: customer.profile_pic,
          cover_pic: customer.cover_pic,
          userName: customer.name || customerId,
        });
        console.log(`✅ Imported customer as restaurant: ${customer.fullName || customer.name}`);
      }
    } catch (error) {
      console.error(`❌ Error importing customer ${customer.id}:`, error);
    }
  }
}

/**
 * Import users
 */
async function importUsers() {
  console.log('👥 Importing users...');
  
  for (const user of usersData as any[]) {
    try {
      const userId = user.id;
      if (!userId) {
        console.log('⚠️  Skipping user without ID:', user);
        continue;
      }
      
      const userRef = doc(collection(db, 'users'), userId);
      const userData: any = {
        name: user.name,
        email: user.email,
        accountType: user.accountType,
      };
      
      if (user.pushToken) {
        userData.pushToken = user.pushToken;
      }
      
      if (user.lastTokenUpdate) {
        const timestamp = convertTimestamp(user.lastTokenUpdate);
        if (timestamp) {
          userData.lastTokenUpdate = timestamp;
        }
      }
      
      if (user.createdAt) {
        userData.createdAt = user.createdAt;
      }
      
      await setDoc(userRef, userData);
      console.log(`✅ Imported user: ${user.name || user.email}`);
    } catch (error) {
      console.error(`❌ Error importing user ${user.id}:`, error);
    }
  }
}

/**
 * Import posts
 */
async function importPosts() {
  console.log('📱 Importing posts...');
  
  for (const post of postsData as any[]) {
    try {
      const postData: any = {
        userName: post.userName,
        content: post.content,
        images: post.images || [],
        restaurantTag: post.restaurantTag || '',
      };
      
      if (post.fullName) postData.fullName = post.fullName;
      if (post.location) postData.location = post.location;
      if (post.price) postData.price = post.price;
      if (post.profile_pic) postData.profile_pic = post.profile_pic;
      
      // Convert timestamp
      if (post.timestamp) {
        const timestamp = convertTimestamp(post.timestamp);
        if (timestamp) {
          postData.timestamp = timestamp;
        } else {
          postData.timestamp = Timestamp.now();
        }
      } else {
        postData.timestamp = Timestamp.now();
      }
      
      await addDoc(collection(db, 'posts'), postData);
      console.log(`✅ Imported post by ${post.userName}`);
    } catch (error) {
      console.error(`❌ Error importing post:`, error);
    }
  }
}

/**
 * Import custom requests
 */
async function importCustomRequests() {
  console.log('🍛 Importing custom requests...');
  
  for (const request of customRequestsData as any[]) {
    try {
      const requestData: any = {
        mealId: request.mealId,
        mealName: request.mealName,
        mealThumbnail: request.mealThumbnail,
        customerUserName: request.customerUserName,
        status: request.status || 'pending',
        restaurantUserName: request.restaurantUserName || [],
        restaurants: request.restaurants || {},
      };
      
      if (request.selectedRestaurantId) {
        requestData.selectedRestaurantId = request.selectedRestaurantId;
      }
      
      // Convert timestamps
      if (request.requestedAt) {
        const timestamp = convertTimestamp(request.requestedAt);
        if (timestamp) {
          requestData.requestedAt = timestamp;
        } else {
          requestData.requestedAt = Timestamp.now();
        }
      } else {
        requestData.requestedAt = Timestamp.now();
      }
      
      if (request.updatedAt) {
        const timestamp = convertTimestamp(request.updatedAt);
        if (timestamp) {
          requestData.updatedAt = timestamp;
        } else {
          requestData.updatedAt = Timestamp.now();
        }
      } else {
        requestData.updatedAt = Timestamp.now();
      }
      
      await addDoc(collection(db, 'customRequests'), requestData);
      console.log(`✅ Imported custom request: ${request.mealName}`);
    } catch (error) {
      console.error(`❌ Error importing custom request:`, error);
    }
  }
}

/**
 * Import menus (just the menu documents, categories/items need to be added separately)
 */
async function importMenus() {
  console.log('📋 Importing menus...');
  
  for (const menu of menusData as any[]) {
    try {
      const menuId = menu.id;
      if (!menuId) {
        console.log('⚠️  Skipping menu without ID:', menu);
        continue;
      }
      
      const menuRef = doc(collection(db, 'menus'), menuId);
      await setDoc(menuRef, {
        username: menu.username,
      });
      console.log(`✅ Imported menu for ${menu.username} (ID: ${menuId})`);
    } catch (error) {
      console.error(`❌ Error importing menu ${menu.id}:`, error);
    }
  }
}

/**
 * Main function to import all data
 */
export async function importFirestoreData() {
  console.log('🚀 Starting Firestore data import...\n');
  
  // Check if any data files are available
  const hasData = restaurantsData.length > 0 || usersData.length > 0 || 
                  postsData.length > 0 || customRequestsData.length > 0 ||
                  menusData.length > 0 || customersData.length > 0;
  
  if (!hasData) {
    throw new Error('No JSON data files found in firestore-data/ folder. Please add JSON files to import data.');
  }
  
  try {
    if (restaurantsData.length > 0) {
    await importRestaurants();
    console.log('\n');
    }
    if (customersData.length > 0) {
    await importCustomers();
    console.log('\n');
    }
    if (usersData.length > 0) {
    await importUsers();
    console.log('\n');
    }
    if (menusData.length > 0) {
    await importMenus();
    console.log('\n');
    }
    if (postsData.length > 0) {
    await importPosts();
    console.log('\n');
    }
    if (customRequestsData.length > 0) {
    await importCustomRequests();
      console.log('\n');
    }
    console.log('✅ Firestore data import complete!');
  } catch (error) {
    console.error('❌ Error importing Firestore data:', error);
    throw error;
  }
}

// Export individual functions if needed
export { 
  importRestaurants, 
  importCustomers,
  importUsers, 
  importMenus, 
  importPosts,
  importCustomRequests
};
