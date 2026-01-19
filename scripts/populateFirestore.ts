/**
 * Firestore Data Population Script
 * 
 * This script populates Firestore with sample data for DineSight app.
 * Run this once to populate your database with sample restaurants, menus, and posts.
 * 
 * Usage:
 * 1. Make sure Firebase is configured and connected
 * 2. Import and run: import { populateFirestore } from './scripts/populateFirestore'
 * 3. Or run directly in a component: await populateFirestore()
 */

import { db } from '../firebaseConfig';
import { 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  Timestamp 
} from 'firebase/firestore';

// Sample restaurants data
const sampleRestaurants = [
  {
    userName: 'kebabjees',
    fullName: 'Kebabjees Restaurant',
    email: 'info@kebabjees.com',
    contactNumber: '+92-300-1234567',
    location: 'Bedian Road, Askari XI, Lahore',
    aboutUs: 'Authentic Pakistani cuisine with a modern twist. Serving the best kebabs and biryani in town since 1995.',
    profile_pic: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400',
    cover_pic: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800'
  },
  {
    userName: 'masalawala',
    fullName: 'Masalawala Restaurant',
    email: 'contact@masalawala.com',
    contactNumber: '+92-300-2345678',
    location: '9-E-2 Block 6-2 Gulberg III, Lahore',
    aboutUs: 'Traditional Pakistani dishes with rich flavors and spices. Family restaurant serving quality food for over 20 years.',
    profile_pic: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400',
    cover_pic: 'https://images.unsplash.com/photo-1551218808-94e220e084d2?w=800'
  },
  {
    userName: 'biryani_house',
    fullName: 'Biryani House',
    email: 'info@biryanihouse.com',
    contactNumber: '+92-300-3456789',
    location: 'Main Boulevard, Gulberg, Lahore',
    aboutUs: 'Specializing in authentic Hyderabadi and Karachi style biryani. Made with premium basmati rice and fresh spices.',
    profile_pic: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400',
    cover_pic: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800'
  },
  {
    userName: 'tikka_inn',
    fullName: 'Tikka Inn',
    email: 'hello@tikkainn.com',
    contactNumber: '+92-300-4567890',
    location: 'MM Alam Road, Gulberg, Lahore',
    aboutUs: 'Best tikka and karahi in Lahore. Open late night for your cravings. Fresh ingredients daily.',
    profile_pic: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=400',
    cover_pic: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800'
  },
  {
    userName: 'pizza_palace',
    fullName: 'Pizza Palace',
    email: 'orders@pizzapalace.com',
    contactNumber: '+92-300-5678901',
    location: 'DHA Phase 5, Lahore',
    aboutUs: 'Wood-fired pizzas with authentic Italian recipes. Also serving pasta, salads, and desserts.',
    profile_pic: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400',
    cover_pic: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=800'
  }
];

// Menu data structure: { restaurantUsername: [categories with items] }
const menuData: Record<string, Array<{categoryName: string, items: Array<{name: string, price: number, description: string, imageUrl: string}>}>> = {
  kebabjees: [
    {
      categoryName: 'Kebabs',
      items: [
        { name: 'Chicken Tikka', price: 850, description: 'Tender chicken pieces marinated in yogurt and spices, grilled to perfection', imageUrl: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400' },
        { name: 'Seekh Kebab', price: 750, description: 'Minced meat kebabs with herbs and spices, served with mint chutney', imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400' },
        { name: 'Chapli Kebab', price: 650, description: 'Traditional Peshawari style flat kebab with special spices', imageUrl: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400' },
        { name: 'Beef Boti', price: 950, description: 'Juicy beef pieces marinated in secret spices, grilled on charcoal', imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400' }
      ]
    },
    {
      categoryName: 'Biryani',
      items: [
        { name: 'Chicken Biryani', price: 1200, description: 'Fragrant basmati rice with tender chicken, served with raita', imageUrl: 'https://images.unsplash.com/photo-1563379091339-03246963d29a?w=400' },
        { name: 'Beef Biryani', price: 1400, description: 'Aromatic rice with succulent beef pieces, traditional recipe', imageUrl: 'https://images.unsplash.com/photo-1563379091339-03246963d29a?w=400' },
        { name: 'Mutton Biryani', price: 1600, description: 'Premium mutton biryani with long grain basmati rice', imageUrl: 'https://images.unsplash.com/photo-1563379091339-03246963d29a?w=400' }
      ]
    },
    {
      categoryName: 'Curries',
      items: [
        { name: 'Chicken Karahi', price: 1100, description: 'Spicy chicken curry cooked in traditional karahi style', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400' },
        { name: 'Mutton Karahi', price: 1500, description: 'Tender mutton cooked with tomatoes and green chilies', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400' },
        { name: 'Chicken Handi', price: 1000, description: 'Creamy chicken curry with special handi masala', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400' }
      ]
    }
  ],
  masalawala: [
    {
      categoryName: 'Main Course',
      items: [
        { name: 'Chicken Biryani', price: 1100, description: 'Traditional biryani with aromatic spices and tender chicken', imageUrl: 'https://images.unsplash.com/photo-1563379091339-03246963d29a?w=400' },
        { name: 'Beef Pulao', price: 1300, description: 'Fragrant rice with beef, cooked with whole spices', imageUrl: 'https://images.unsplash.com/photo-1563379091339-03246963d29a?w=400' },
        { name: 'Chicken Karahi', price: 1050, description: 'Spicy and flavorful chicken karahi', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400' }
      ]
    },
    {
      categoryName: 'Appetizers',
      items: [
        { name: 'Chicken Wings', price: 650, description: 'Crispy fried chicken wings with special sauce', imageUrl: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=400' },
        { name: 'Spring Rolls', price: 450, description: 'Crispy vegetable spring rolls with dipping sauce', imageUrl: 'https://images.unsplash.com/photo-1615367423057-6db5f4279e65?w=400' },
        { name: 'Chicken Samosa', price: 300, description: 'Golden fried samosas filled with spiced chicken', imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400' }
      ]
    }
  ],
  biryani_house: [
    {
      categoryName: 'Biryani Specials',
      items: [
        { name: 'Hyderabadi Biryani', price: 1500, description: 'Authentic Hyderabadi style biryani with mutton', imageUrl: 'https://images.unsplash.com/photo-1563379091339-03246963d29a?w=400' },
        { name: 'Karachi Biryani', price: 1400, description: 'Spicy Karachi style biryani with potatoes', imageUrl: 'https://images.unsplash.com/photo-1563379091339-03246963d29a?w=400' },
        { name: 'Chicken Biryani', price: 1200, description: 'Classic chicken biryani with basmati rice', imageUrl: 'https://images.unsplash.com/photo-1563379091339-03246963d29a?w=400' },
        { name: 'Beef Biryani', price: 1600, description: 'Premium beef biryani with aromatic spices', imageUrl: 'https://images.unsplash.com/photo-1563379091339-03246963d29a?w=400' }
      ]
    },
    {
      categoryName: 'Accompaniments',
      items: [
        { name: 'Raita', price: 150, description: 'Cool yogurt with cucumber and mint', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400' },
        { name: 'Salad', price: 100, description: 'Fresh mixed salad', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400' },
        { name: 'Pickle', price: 80, description: 'Spicy mixed pickle', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400' }
      ]
    }
  ],
  tikka_inn: [
    {
      categoryName: 'Tikka Specials',
      items: [
        { name: 'Chicken Tikka', price: 800, description: 'Tender chicken tikka with special marinade', imageUrl: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400' },
        { name: 'Beef Tikka', price: 1000, description: 'Juicy beef tikka pieces', imageUrl: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400' },
        { name: 'Fish Tikka', price: 900, description: 'Fresh fish tikka with lemon', imageUrl: 'https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400' }
      ]
    },
    {
      categoryName: 'Karahi',
      items: [
        { name: 'Chicken Karahi', price: 1100, description: 'Spicy chicken karahi', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400' },
        { name: 'Mutton Karahi', price: 1500, description: 'Tender mutton karahi', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400' },
        { name: 'Chicken Handi', price: 1050, description: 'Creamy chicken handi', imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400' }
      ]
    }
  ],
  pizza_palace: [
    {
      categoryName: 'Pizzas',
      items: [
        { name: 'Margherita Pizza', price: 1200, description: 'Classic pizza with tomato, mozzarella, and basil', imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400' },
        { name: 'Pepperoni Pizza', price: 1400, description: 'Spicy pepperoni with mozzarella cheese', imageUrl: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=400' },
        { name: 'BBQ Chicken Pizza', price: 1500, description: 'BBQ sauce, chicken, onions, and cheese', imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400' },
        { name: 'Supreme Pizza', price: 1600, description: 'All toppings: pepperoni, sausage, peppers, mushrooms', imageUrl: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=400' }
      ]
    },
    {
      categoryName: 'Pasta',
      items: [
        { name: 'Spaghetti Carbonara', price: 1100, description: 'Creamy pasta with bacon and parmesan', imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=400' },
        { name: 'Fettuccine Alfredo', price: 1050, description: 'Rich and creamy alfredo sauce', imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=400' },
        { name: 'Penne Arrabbiata', price: 1000, description: 'Spicy tomato sauce with garlic', imageUrl: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=400' }
      ]
    },
    {
      categoryName: 'Salads',
      items: [
        { name: 'Caesar Salad', price: 800, description: 'Fresh romaine lettuce with caesar dressing', imageUrl: 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400' },
        { name: 'Greek Salad', price: 750, description: 'Mixed greens with feta, olives, and tomatoes', imageUrl: 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400' }
      ]
    }
  ]
};

// Sample posts
const samplePosts = [
  {
    userName: 'kebabjees',
    fullName: 'Kebabjees Restaurant',
    content: 'Fresh kebabs coming right up! 🔥 Our special chicken tikka is back on the menu. Order now!',
    images: ['https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=600'],
    location: 'Lahore',
    restaurantTag: 'kebabjees',
    price: '850'
  },
  {
    userName: 'masalawala',
    fullName: 'Masalawala Restaurant',
    content: 'Weekend special: Chicken Biryani with raita and salad. Limited time offer! 🍛',
    images: ['https://images.unsplash.com/photo-1563379091339-03246963d29a?w=600'],
    location: 'Lahore',
    restaurantTag: 'masalawala',
    price: '1100'
  },
  {
    userName: 'biryani_house',
    fullName: 'Biryani House',
    content: 'Authentic Hyderabadi Biryani now available! Made with premium basmati rice and fresh spices. 🍚',
    images: ['https://images.unsplash.com/photo-1563379091339-03246963d29a?w=600'],
    location: 'Lahore',
    restaurantTag: 'biryani_house',
    price: '1500'
  },
  {
    userName: 'pizza_palace',
    fullName: 'Pizza Palace',
    content: 'New wood-fired pizzas are here! Try our signature Margherita with fresh basil. 🍕',
    images: ['https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600'],
    location: 'Lahore',
    restaurantTag: 'pizza_palace',
    price: '1200'
  }
];

/**
 * Populate restaurants collection
 */
async function populateRestaurants() {
  console.log('🍽️  Populating restaurants...');
  
  for (const restaurant of sampleRestaurants) {
    try {
      const restaurantRef = doc(collection(db, 'restaurants'), restaurant.userName);
      await setDoc(restaurantRef, restaurant);
      console.log(`✅ Created restaurant: ${restaurant.fullName}`);
    } catch (error) {
      console.error(`❌ Error creating restaurant ${restaurant.userName}:`, error);
    }
  }
}

/**
 * Populate menus with categories and items
 */
async function populateMenus() {
  console.log('📋 Populating menus...');
  
  for (const restaurant of sampleRestaurants) {
    const username = restaurant.userName;
    const categories = menuData[username];
    
    if (!categories) {
      console.log(`⚠️  No menu data for ${username}`);
      continue;
    }
    
    try {
      // Create menu document
      const menuRef = doc(collection(db, 'menus'));
      await setDoc(menuRef, { username });
      const menuId = menuRef.id;
      console.log(`✅ Created menu for ${username} (ID: ${menuId})`);
      
      // Create categories and items
      const categoriesCollectionRef = collection(menuRef, 'categories');
      
      for (const category of categories) {
        // Create category document
        const categoryDocRef = doc(categoriesCollectionRef);
        await setDoc(categoryDocRef, { name: category.categoryName });
        const categoryId = categoryDocRef.id;
        console.log(`  ✅ Created category: ${category.categoryName}`);
        
        // Create items in this category
        const itemsCollectionRef = collection(categoryDocRef, 'items');
        for (const item of category.items) {
          const itemDocRef = doc(itemsCollectionRef);
          await setDoc(itemDocRef, {
            name: item.name,
            price: item.price,
            description: item.description,
            imageUrl: item.imageUrl
          });
          console.log(`    ✅ Created item: ${item.name}`);
        }
      }
    } catch (error) {
      console.error(`❌ Error creating menu for ${username}:`, error);
    }
  }
}

/**
 * Populate posts collection
 */
async function populatePosts() {
  console.log('📱 Populating posts...');
  
  for (const post of samplePosts) {
    try {
      await addDoc(collection(db, 'posts'), {
        ...post,
        timestamp: Timestamp.now()
      });
      console.log(`✅ Created post by ${post.userName}`);
    } catch (error) {
      console.error(`❌ Error creating post for ${post.userName}:`, error);
    }
  }
}

/**
 * Main function to populate all data
 */
export async function populateFirestore() {
  console.log('🚀 Starting Firestore data population...\n');
  
  try {
    await populateRestaurants();
    console.log('\n');
    await populateMenus();
    console.log('\n');
    await populatePosts();
    console.log('\n✅ Firestore population complete!');
  } catch (error) {
    console.error('❌ Error populating Firestore:', error);
    throw error;
  }
}

// Export individual functions if needed
export { populateRestaurants, populateMenus, populatePosts };
