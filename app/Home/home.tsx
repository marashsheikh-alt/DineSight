import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { fetchRestaurants, Restaurant } from "../services/restaurantService";
import { fetchMenuData, Category } from "../services/menuService";

// Static cache to persist data between component mounts
let cachedRestaurants: Restaurant[] | null = null;

// New cache for prefetched restaurant menu data
interface PrefetchedMenuData {
  [restaurantUserName: string]: Category[];
}
let prefetchedMenuData: PrefetchedMenuData = {};

const Home: React.FC = () => {
  const router = useRouter();
  const isInitialMount = useRef(true);
  
  // Hard-coded arrays for flash offers and new arrivals remain unchanged
  const flashOffers = [
    { id: 1, title: "Flash Offer", description: "Hot deals with the best discounts.", image: require("../../assets/burger.png") },
    { id: 2, title: "Hot Deal", description: "Enjoy the freshest meals today.", image: require("../../assets/pizza.png") },
  ];

  const newArrivals = [
    { id: 1, name: "Chicken Biryani", location: "Karachi Naseeb Biryani, Lahore", image: require("../../assets/biryani.png") },
    { id: 2, name: "Shinwari Karahi", location: "Charsi Tikka, Lahore", image: require("../../assets/karahi.png") },
    { id: 3, name: "Chicken Karahi", location: "Amritsar Tikka, Lahore", image: require("../../assets/karahi.png") },
  ];

  // State for restaurants fetched from Firebase
  const [restaurants, setRestaurants] = useState<Restaurant[]>(cachedRestaurants || []);
  const [loading, setLoading] = useState<boolean>(cachedRestaurants ? false : true);
  const [prefetchingStatus, setPrefetchingStatus] = useState<{[key: string]: boolean}>({});

  // Prefetch menu data for a restaurant
  const prefetchRestaurantData = async (restaurant: Restaurant) => {
    try {
      // Skip if already prefetched
      if (prefetchedMenuData[restaurant.userName]) {
        console.log(`Already prefetched data for ${restaurant.userName}`);
        return;
      }

      // Mark as prefetching
      setPrefetchingStatus(prev => ({...prev, [restaurant.userName]: true}));
      
      console.log(`Prefetching menu data for ${restaurant.userName}`);
      const menuData = await fetchMenuData(restaurant.userName);
      
      // Store in our cache
      prefetchedMenuData[restaurant.userName] = menuData;
      console.log(`Successfully prefetched menu data for ${restaurant.userName}`);
      
      // Mark as done prefetching
      setPrefetchingStatus(prev => ({...prev, [restaurant.userName]: false}));
    } catch (error) {
      console.error(`Error prefetching data for ${restaurant.userName}:`, error);
      setPrefetchingStatus(prev => ({...prev, [restaurant.userName]: false}));
    }
  };

  // Prefetch the first 5 restaurants' menu data
  const prefetchTopRestaurants = async (restaurantList: Restaurant[]) => {
    // Take only the first 5 restaurants
    const topRestaurants = restaurantList.slice(0, 5);
    console.log(`Starting to prefetch data for ${topRestaurants.length} restaurants`);
    
    // Prefetch them one by one to not overload the system
    for (const restaurant of topRestaurants) {
      await prefetchRestaurantData(restaurant);
    }
  };

  // Handle restaurant click - use prefetched data if available
  const handleRestaurantClick = (restaurant: Restaurant) => {
    router.push({
      pathname: "/Restaurant/RestaurantDetail",
      params: {
        restaurantuserName: restaurant.userName, 
        fullName: restaurant.fullName,
        location: restaurant.location,
        cover_pic: restaurant.cover_pic,
        // If we have prefetched data, pass a flag indicating it's available
        prefetchedData: prefetchedMenuData[restaurant.userName] ? 'true' : 'false',
      },
    });
  };

  // Fetch restaurants from Firebase on mount
  useEffect(() => {
    // Check if we need to fetch data or can use cache
    const getRestaurants = async () => {
      // If we have cached data and not the first mount, use it
      if (cachedRestaurants && !isInitialMount.current) {
        console.log("Using cached restaurant data");
        
        // Still prefetch if needed, but don't wait for it
        if (Object.keys(prefetchedMenuData).length === 0) {
          prefetchTopRestaurants(cachedRestaurants);
        }
        return;
      }
      
      // No cache or first mount, fetch from Firebase
      try {
        const data = await fetchRestaurants();
        setRestaurants(data);
        // Update our cache
        cachedRestaurants = data;
        
        // Prefetch menu data for top restaurants
        prefetchTopRestaurants(data);
      } catch (error) {
        console.error("Error fetching restaurants:", error);
      } finally {
        setLoading(false);
        // Not initial mount anymore
        isInitialMount.current = false;
      }
    };
    
    getRestaurants();
  }, []);

  return (
    <View style={styles.container}>
      {/* Header Section */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.location}
          onPress={() => router.push("/GoogleMaps/googlemaps")}
        >
          <Ionicons name="location-outline" size={20} color="green" />
          <Text style={styles.locationText}>DHA Rahbar, Lahore</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.userIcon}
          onPress={() => router.push("/Profile/profile")}
        >
          <Image 
            source={require("../../assets/restonboardlogo.png")} 
            style={styles.logoImage}
            resizeMode="contain"
          />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={true}
        bounces={true}
      >
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={24} color="gray" />
          <TextInput
            placeholder="Search"
            placeholderTextColor="#000"
            style={styles.searchInput}
          />
        </View>

        {/* Flash Offers Section */}
        <View style={styles.flashOfferContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {flashOffers.map((offer) => (
              <TouchableOpacity key={offer.id} style={styles.flashOfferCard}>
                <View style={styles.flashOfferInfo}>
                  <Text style={styles.flashOfferTitle}>{offer.title}</Text>
                  <Text style={styles.flashOfferDescription}>
                    {offer.description}
                  </Text>
                </View>
                <Image source={offer.image} style={styles.flashOfferImage} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Today's New Arrivals Section */}
        <View style={styles.todayNewArrivableContainer}>
          <Text style={styles.sectionTitle}>Today New Arrival</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {newArrivals.map((item) => (
              <View key={item.id} style={styles.card}>
                <Image source={item.image} style={styles.cardImage} />
                <Text style={styles.cardTitle}>{item.name}</Text>
                <View style={styles.cardLocation}>
                  <Ionicons name="location-sharp" size={16} color="green" />
                  <Text style={styles.cardLocationText}>{item.location}</Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* Booking Restaurant Section */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Booking Restaurant</Text>
          {loading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color="#32B768" style={{ marginTop: 20 }} />
          </View>
        ) : (
          // Render the list of restaurants once data is loaded
          restaurants.map((restaurant, index) => (
            <TouchableOpacity
              key={restaurant.id || restaurant.userName || `restaurant-${index}`}
              style={styles.restaurantCard}
              onPress={() => handleRestaurantClick(restaurant)}
            >
              <Image
                source={restaurant.profile_pic ? { uri: restaurant.profile_pic } : require("../../assets/masalawala.png")}
                style={styles.restaurantImage}
              />
              <View style={styles.restaurantInfo}>
                <Text style={styles.restaurantName}>{restaurant.userName}</Text>
                <View style={styles.cardLocation}>
                  <Ionicons name="location-sharp" size={16} color="green" />
                  <Text style={styles.restaurantAddress}>{restaurant.location}</Text>
                </View>
                {/* Prefetching indicator - optional, can be removed in production */}
                {index < 5 && prefetchingStatus[restaurant.userName] && (
                  <Text style={styles.prefetchingText}>Loading menu...</Text>
                )}
                {index < 5 && prefetchedMenuData[restaurant.userName] && (
                  <Text style={styles.prefetchedText}>Menu ready</Text>
                )}
              </View>
              <TouchableOpacity style={styles.bookButton}>
                <Text style={styles.bookButtonText}>Book</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          ))
        )}
        </View>
      </ScrollView>

      {/* Bottom Navigation Bar */}
      <View style={styles.navigationBar}>
        <TouchableOpacity onPress={() => router.push("/")}>
          <Ionicons name="home" size={30} color="green" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Chatbot/chatbot")}>
          <MaterialIcons name="smart-toy" size={24} color="gray" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Posts/Posting")}>
          <MaterialIcons name="event-note" size={24} color="gray" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Customize/CustomHome")}>
          <Ionicons name="restaurant" size={24} color="gray" />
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
    paddingTop:50,
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 100,
    paddingHorizontal: 0,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    position: "relative",
  },
  location: {
    flexDirection: "row",
    alignItems: "center",
  },
  userIcon: {
    position: "absolute",
    right: 16,
  },
  logoImage: {
    width: 70,
    height: 70,
    borderRadius: 16,
  },
  locationText: {
    marginLeft: 4,
    color: "green",
    fontWeight: "600",
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f2f2f2",
    borderRadius: 8,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 8,
    paddingVertical:8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    color: "#000",
  },
  sectionContainer: {
    marginTop: 20,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  flashOfferCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#51c27996",
    borderRadius: 10,
    marginRight: 16,
    paddingVertical: 16,
    paddingLeft:16,
  },
  flashOfferInfo: {
    flex: 1,
    maxWidth: 180,
  },
  flashOfferTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  flashOfferDescription: {
    color: "white",
    marginTop: 4,
    fontSize: 15,
    lineHeight: 18,
    overflow: "hidden",
    paddingRight:20,
  },
  flashOfferImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  card: {
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    marginRight: 16,
    padding: 8,
    width: 180,
    paddingBottom:20,
  },
  cardImage: {
    marginHorizontal:16,
    width: 130,
    height: 110,
    borderRadius: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 8,
  },
  cardLocation: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  cardLocationText: {
    marginLeft: 4,
    color: "gray",
    fontSize: 12,
  },
  restaurantCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f2f2f2",
    borderRadius: 8,
    marginTop: 5,
    padding: 12,
  },
  restaurantImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  restaurantInfo: {
    flex: 1,
    marginLeft: 12,
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: "bold",
  },
  restaurantAddress: {
    marginLeft:4,
    color: "gray",
    marginTop: 4,
    fontSize: 12,
  },
  bookButton: {
    backgroundColor: "green",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
  },
  bookButtonText: {
    color: "#fff",
    fontWeight: "bold",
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
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  flashOfferContainer: {
    height:110,
    marginLeft:16,
    marginTop: 16,
    marginBottom: 16,
  },
  todayNewArrivableContainer: {
    height:220,
    marginTop: 16,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  prefetchingText: {
    fontSize: 10,
    color: '#ff9800',
    marginTop: 2,
  },
  prefetchedText: {
    fontSize: 10,
    color: '#32B768',
    marginTop: 2,
  },
});

export default Home;
