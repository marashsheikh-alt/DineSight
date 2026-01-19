import { db } from '../../firebaseConfig'; // Correct path to firebaseConfig.js
import { collection, getDocs, query, where, addDoc, doc, setDoc } from 'firebase/firestore';
import { uploadImageToCloudinary } from "./postService";
import logger from '../utils/logger';


// Assume this is inside a React component
// Define the types for the menu item
export interface MenuItem {
  id: string;
  name: string;
  price: number;
  description: string;
  imageUrl: string;
}

// Define the types for the category
export interface Category {
  id: string;
  name: string;
  items: MenuItem[];
}

let restaurantId: string | null = null;

export const setRestaurantId = (id: string) => {
  restaurantId = id;
};

export const getRestaurantId = (): string | null => {
  return restaurantId;
};
// Function to fetch menu data based on restaurant username
export const fetchMenuData = async (restaurantUsername: string): Promise<Category[]> => {
  try {
    logger.debug('Fetching categories for restaurant:', restaurantUsername);
    // Reference to the 'menus' collection and query by 'username' field
    const menusRef = collection(db, 'menus');
    const q = query(menusRef, where('username', '==', restaurantUsername));

    logger.debug('Querying menus collection with username:', restaurantUsername);

    // Get all documents matching the username
    const menusSnapshot = await getDocs(q);
    logger.debug('Menus snapshot:', menusSnapshot);

    if (menusSnapshot.empty) {
      logger.debug('No menus found for this restaurant. Menu will be created when first category/item is added.');
      return [];
    }

    // Assuming there's only one document for the restaurant with the username
    const restaurantDoc = menusSnapshot.docs[0];
    logger.debug('Found restaurant document:', restaurantDoc.id);
    const restaurantId = restaurantDoc.id;  // The restaurant ID
    setRestaurantId(restaurantId);

    // Reference to the 'categories' collection of this restaurant document
    const categoriesRef = collection(restaurantDoc.ref, 'categories');
    const categoriesSnapshot = await getDocs(categoriesRef);
    logger.debug('Categories snapshot for restaurant:', categoriesSnapshot);

    if (categoriesSnapshot.empty) {
      logger.debug('No categories found for this restaurant.');
      return [];
    }

    // Logging the category documents
    categoriesSnapshot.forEach((categoryDoc) => {
      logger.debug('Category doc:', categoryDoc.id, '=>', categoryDoc.data());
    });

    // Map categories and their items
    const categories: Category[] = await Promise.all(
      categoriesSnapshot.docs.map(async (categoryDoc) => {
        logger.debug('Processing category:', categoryDoc.id);

        const itemsRef = collection(categoriesRef, categoryDoc.id, 'items');
        logger.debug('Items collection reference:', itemsRef);

        // Get all items for the category
        const itemsSnapshot = await getDocs(itemsRef);
        logger.debug('Items snapshot for category', categoryDoc.id, ':', itemsSnapshot);

        if (itemsSnapshot.empty) {
          logger.debug('No items found for category:', categoryDoc.id);
        }

        // Map items and ensure all fields are included
        const items: MenuItem[] = itemsSnapshot.docs.map((itemDoc) => ({
          id: itemDoc.id,
          name: itemDoc.data().name,
          price: itemDoc.data().price,
          description: itemDoc.data().description,
          imageUrl: itemDoc.data().imageUrl,
        }));

        logger.debug('Items for category', categoryDoc.id, ':', items);

        return {
          id: categoryDoc.id,
          name: categoryDoc.data().name,
          items,
        };
      })
    );

    logger.debug('Categories data fetched successfully:', categories);
    return categories; // Return categories with their items
  } catch (error) {
    logger.error('Error fetching menu data: ', error);
    return [];
  }
};

// Function to create or get menu document for a restaurant
export const ensureMenuDocument = async (restaurantUsername: string): Promise<string | null> => {
  try {
    const menusRef = collection(db, 'menus');
    const q = query(menusRef, where('username', '==', restaurantUsername));
    const menusSnapshot = await getDocs(q);

    if (!menusSnapshot.empty) {
      const menuDoc = menusSnapshot.docs[0];
      setRestaurantId(menuDoc.id);
      return menuDoc.id;
    }

    // Create menu document if it doesn't exist
    const menuRef = doc(collection(db, 'menus'));
    await setDoc(menuRef, { username: restaurantUsername });
    setRestaurantId(menuRef.id);
    logger.debug('Created menu document for:', restaurantUsername);
    return menuRef.id;
  } catch (error) {
    logger.error('Error ensuring menu document:', error);
    return null;
  }
};

// Function to create a new category
export const createCategory = async (
  restaurantUsername: string,
  categoryName: string
): Promise<string | null> => {
  try {
    // Ensure menu document exists
    const menuId = await ensureMenuDocument(restaurantUsername);
    if (!menuId) {
      logger.error('Could not create or find menu document');
      return null;
    }

    // Create category
    const categoryRef = doc(collection(db, 'menus', menuId, 'categories'));
    await setDoc(categoryRef, { name: categoryName });
    logger.debug('Created category:', categoryName, 'with ID:', categoryRef.id);
    return categoryRef.id;
  } catch (error) {
    logger.error('Error creating category:', error);
    return null;
  }
};

// Function to add a new menu item to a specific category
export const addMenuItem = async (
  categoryId: string,
  itemData: MenuItem,
  image: string
): Promise<boolean> => {
  try {
    logger.debug('Adding new menu item:', itemData);

    let imageUrl: string | null = null;
    if (image) {
      logger.debug("Uploading image to Cloudinary...");
      imageUrl = await uploadImageToCloudinary(image); // Upload image to Cloudinary
      logger.debug("Uploaded image URL:", imageUrl);
    }

    // Get restaurantId from the global service
    const restaurantId = getRestaurantId();

    // If restaurantId is null, return false and handle the error
    if (!restaurantId) {
      logger.debug('Restaurant ID is not available');
      return false; // Or handle the error appropriately
    }

    logger.debug("Restaurant ID:", restaurantId);

    // Reference to the category document inside the 'menus' collection
    const categoryRef = doc(db, 'menus', restaurantId, 'categories', categoryId);

    // Reference to the `items` subcollection inside the category document
    const itemsRef = collection(categoryRef, 'items');
    logger.debug('Adding item to items subcollection in category:', categoryRef);

    // Log data before performing the actual operation
    logger.debug("Item Data:", {
      name: itemData.name,
      price: itemData.price,
      description: itemData.description,
      imageUrl,
    });

    // Attempt to add the new item to the Firestore collection
    const docRef = await addDoc(itemsRef, {
      name: itemData.name,
      price: itemData.price,
      description: itemData.description,
      imageUrl,
    });

    // Log the success of adding the document
    logger.debug('Menu item added successfully! Document ID:', docRef.id);
    return true;
  } catch (error) {
    logger.error('Error adding menu item:', error);
    return false;
  }
};

const menuService = {
  fetchMenuData,
  createCategory,
  ensureMenuDocument
};

export default menuService;