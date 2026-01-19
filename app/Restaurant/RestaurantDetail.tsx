import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet , ActivityIndicator, SafeAreaView, Platform, StatusBar} from 'react-native';
import { Ionicons,MaterialIcons } from '@expo/vector-icons';
import { fetchMenuData } from '../services/menuService';
import { Category, MenuItem } from '../services/menuService';
import { useRouter, useLocalSearchParams } from "expo-router";
import { fetchRestaurantByUsername, Restaurant } from "../services/restaurantService";
import NotificationBadge from '../components/NotificationBadge';

// Create a cache for restaurant menu data
interface PrefetchedMenuData {
  [restaurantUserName: string]: Category[];
}
// This should be shared with the Home screen in a real app
let prefetchedMenuData: PrefetchedMenuData = {};

const RestaurantDetailsScreen = () => {

  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryIndex, setSelectedCategoryIndex] = useState(0);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const params = useLocalSearchParams();
  const restaurantuserName = Array.isArray(params.restaurantuserName)
    ? params.restaurantuserName[0]
    : params.restaurantuserName;
  const ResfullName = Array.isArray(params.fullName)
    ? params.fullName[0]
    : params.fullName;
  const Reslocation = Array.isArray(params.location)
    ? params.location[0]
    : params.location;
  const Rescover_pic = Array.isArray(params.cover_pic)
    ? params.cover_pic[0]
    : params.cover_pic;
  const hasPrefetchedData = params.prefetchedData === 'true';

  useEffect(() => {
    const getData = async () => {
      try {
        // Check if we have prefetched data for this restaurant
        if (hasPrefetchedData && prefetchedMenuData[restaurantuserName]) {
          console.log(`Using prefetched menu data for ${restaurantuserName}`);
          setCategories(prefetchedMenuData[restaurantuserName]);
          setLoading(false);
          return;
        }
        
        // Otherwise fetch data normally
        console.log(`Fetching menu data for ${restaurantuserName}`);
        const menuData = await fetchMenuData(restaurantuserName);
        setCategories(menuData);
        
        // Store in our cache for future use
        prefetchedMenuData[restaurantuserName] = menuData;
        
      } catch (error) {
        console.error(`Error loading menu data for ${restaurantuserName}:`, error);
      } finally {
        setLoading(false);
      }
    };
    
    getData();
  }, [restaurantuserName, hasPrefetchedData]);


  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#32B768" />
      {/* Header */}
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.push('/Home/home')}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Restaurant Details</Text>
        </View>
      </SafeAreaView>


      <ScrollView style={styles.content}>
        {/* Restaurant Info */}
        <View style={styles.infoContainer}>
          <View style={styles.infoHeader}>
            <Text style={styles.restaurantName}>{ResfullName}</Text>
            <TouchableOpacity>
              <Text style={styles.reserveText}>Reserve Table</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.restaurantAddress}>
            <Ionicons name="location-outline" size={16} color="green" />{Reslocation}
          </Text>

          <Image
            source={Rescover_pic ? { uri: Rescover_pic } : require("../../assets/img_placeholder.png")} 
            style={styles.restaurantImage}
            resizeMode="cover"
          />

          <View style={styles.statusContainer}>
            <Text style={styles.status}>
              <Ionicons name="ellipse" size={12} color="32B768" /> Open today
            </Text>
            <Text style={styles.timings}>10:00 AM - 12:00 PM</Text>
            <TouchableOpacity>
              <Text style={styles.visitLink}>
                <Ionicons name="navigate-outline" size={16} color="#1e90ff" /> Visit the Restaurant
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Menu Section */}
      <View style={styles.menuContainer}>
        <View style={styles.menuHeader}>
          <Text style={styles.menuTitle}>Menu</Text>
        <TouchableOpacity>
          <Text style={styles.customizeText}>Customize &gt;</Text>
        </TouchableOpacity>
      </View>

  {/* Dynamic Categories */}
  {loading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color="#32B768" style={{ marginTop: 20 }} />
          </View>
        ) :(
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categories}>
    {categories.map((category, index) => {
      const isActive = index === selectedCategoryIndex;
      return (
        <TouchableOpacity
          key={category.id}
          style={[styles.categoryButton, isActive ? styles.activeCategory : null]}
          onPress={() => setSelectedCategoryIndex(index)}
        >
          <Text style={isActive ? styles.categoryTextActive : styles.categoryText}>
            {category.name}
          </Text>
        </TouchableOpacity>
      );
    })}
  </ScrollView>)
  }

  {/* Menu Items for Selected Category */}
  {categories[selectedCategoryIndex]?.items?.map((item) => (
    <View key={item.id} style={styles.menuItem}>
      <Image source={{ uri: item.imageUrl }} style={styles.menuItemImage} />
      <View style={styles.menuItemDetails}>
        <Text style={styles.menuItemName}>{item.name}</Text>
        <Text style={styles.menuItemDescription}>{item.description}</Text>
      </View>
      <View style={styles.menuItemPrice}>
        <Text style={styles.priceText}>Rs {item.price}</Text>
        <TouchableOpacity>
          <Ionicons name="cart-outline" size={24} color="#32B768" />
        </TouchableOpacity>
      </View>
    </View>
  ))}
    </View>

      </ScrollView>


      {/* Bottom Navigation Bar */}
      <View style={styles.navigationBar}>
        <TouchableOpacity onPress={() => router.push("/")}>
          <Ionicons name="home" size={24} color="green" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Chatbot/chatbot")}>
          <MaterialIcons name="smart-toy" size={24} color="gray" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Posts/Posting")}>
          <MaterialIcons name="event-note" size={24} color="gray" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Admin/CustomRequests")}>
          <View style={{ position: 'relative' }}>
            <Ionicons name="notifications-outline" size={24} color="gray" />
            <NotificationBadge />
          </View>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Profile/profile")}>
          <Ionicons name="person-outline" size={24} color="gray" />
        </TouchableOpacity>
      </View>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  safeArea: {
    backgroundColor: '#32B768',
  },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    backgroundColor: '#32B768',
    position: 'relative',
    paddingHorizontal: 16,
  },
  backButton: {
    position: 'absolute',
    left: 16,
    zIndex: 1,
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    marginBottom:50,
  },
  infoContainer: {
    marginTop: 16,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  restaurantName: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  reserveText: {
    color: '#32B768',
    fontWeight: 'bold',
  },
  restaurantAddress: {
    marginTop: 4,
    color: 'gray',
    fontSize: 14,
  },
  restaurantImage: {
    width: '100%',
    height: 200,
    marginTop: 16,
    borderRadius: 8,
  },
  statusContainer: {
    marginTop: 12,
  },
  status: {
    fontSize: 14,
    color: 'green',
  },
  timings: {
    fontSize: 14,
    color: 'gray',
  },
  visitLink: {
    fontSize: 14,
    color: '#1e90ff',
    marginTop: 4,
  },
  menuContainer: {
    marginTop: 24,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  customizeText: {
    color: '#1e90ff',
  },
  categories: {
    marginTop: 12,
    flexDirection: 'row',
  },
  categoryButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#f2f2f2',
    borderRadius: 20,
    marginRight: 8,
  },
  activeCategory: {
    backgroundColor: '#32B768',
  },
  categoryText: {
    color: '#000',
  },
  categoryTextActive: {
    color: '#fff',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    marginTop: 16,
  },
  menuItemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  menuItemDetails: {
    flex: 1,
    marginLeft: 16,
  },
  menuItemName: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  menuItemDescription: {
    fontSize: 14,
    color: 'gray',
  },
  menuItemPrice: {
    alignItems: 'center',
  },
  priceText: {
    fontWeight: 'bold',
    color: '#32B768',
  },
  bookingButton: {
    backgroundColor: '#32B768',
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookingText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 20,
    paddingBottom:13
  },

  navigationBar: {
    height:80,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: "#f2f2f2",
    position: "absolute", // Fixes the navigation bar to the bottom
    bottom: 0, // Positions it at the bottom of the screen
    left: 0, // Ensures it spans across the width
    right: 0, // Ensures it spans across the width
  },
});

export default RestaurantDetailsScreen;