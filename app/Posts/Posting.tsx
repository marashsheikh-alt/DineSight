import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, Image, TouchableOpacity, FlatList, StyleSheet, ActivityIndicator, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, FontAwesome, MaterialIcons, Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import PostModal from '../components/PostModal';
import BottomNavigationBar from "../components/BottomNavBar";
import { getPosts, Post } from '../services/postService';
import { fetchRestaurantByUsername, Restaurant } from '../services/restaurantService';

// Static cache to persist post data between component instances
let cachedPosts: Post[] | null = null;
let cachedRestaurants: Map<string, Restaurant> = new Map();

// Format post date to show relative time or formatted date
const formatPostDate = (timestamp: Date | any): string => {
  try {
    let date: Date;
    
    // Handle different timestamp formats
    if (timestamp instanceof Date) {
      date = timestamp;
    } else if (timestamp?.toDate) {
      // Firestore Timestamp
      date = timestamp.toDate();
    } else if (timestamp?.seconds) {
      // Timestamp with seconds
      date = new Date(timestamp.seconds * 1000);
    } else {
      date = new Date(timestamp);
    }
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return 'Recently';
    }
    
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    // Less than a minute ago
    if (diffInSeconds < 60) {
      return 'Just now';
    }
    
    // Less than an hour ago
    if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
    }
    
    // Less than 24 hours ago
    if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
    }
    
    // Less than 7 days ago
    if (diffInSeconds < 604800) {
      const days = Math.floor(diffInSeconds / 86400);
      if (days === 1) {
        return 'Yesterday';
      }
      return `${days} days ago`;
    }
    
    // More than a week ago - show formatted date
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Recently';
  }
};

export default function HomeScreen() {
  const router = useRouter();
  const isInitialMount = useRef(true);
  const [posts, setPosts] = useState<Post[]>(cachedPosts || []);
  const [restaurants, setRestaurants] = useState<Map<string, Restaurant>>(cachedRestaurants);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(cachedPosts ? false : true);

  // Temporary user data 
  const currentUser = {
    id: '1',
    name: 'Usman Udin'
  };

  useEffect(() => {
    const loadPosts = async () => {
      // If we have cached data and not the first mount, use it
      if (cachedPosts && !isInitialMount.current) {
        console.log("Using cached posts data");
        return;
      }

      try {
        const fetchedPosts = await getPosts();
        setPosts(fetchedPosts);
        // Update our cache
        cachedPosts = fetchedPosts;

        // Fetch restaurant data for all posts
        const restaurantMap = new Map<string, Restaurant>();
        const uniqueRestaurantTags = [...new Set(fetchedPosts.map(post => post.restaurantTag).filter(Boolean))];
        
        await Promise.all(
          uniqueRestaurantTags.map(async (tag) => {
            if (!cachedRestaurants.has(tag)) {
              try {
                const restaurant = await fetchRestaurantByUsername(tag);
                if (restaurant) {
                  restaurantMap.set(tag, restaurant);
                  cachedRestaurants.set(tag, restaurant);
                }
              } catch (error) {
                console.error(`Error fetching restaurant ${tag}:`, error);
              }
            } else {
              restaurantMap.set(tag, cachedRestaurants.get(tag)!);
            }
          })
        );

        setRestaurants(new Map(restaurantMap));
      } catch (error) {
        console.error('Error loading posts:', error);
        alert('Error loading posts');
      } finally {
        setLoading(false);
        isInitialMount.current = false;
      }
    };

    loadPosts();
  }, []);

  const renderPost = ({ item }: { item: Post }) => {
    // Get restaurant data for this post
    const restaurant = item.restaurantTag ? restaurants.get(item.restaurantTag) : null;
    
    // Determine which images to display
    // Priority: 1. Post images, 2. Restaurant cover_pic, 3. Restaurant profile_pic, 4. Placeholder
    let displayImages: string[] = [];
    
    if (item.images && item.images.length > 0) {
      displayImages = item.images;
    } else if (restaurant?.cover_pic) {
      displayImages = [restaurant.cover_pic];
    } else if (restaurant?.profile_pic) {
      displayImages = [restaurant.profile_pic];
    } else {
      // Use placeholder - we'll handle this in the render
      displayImages = [];
    }

    const getImageSource = (uri: string) => {
      if (!uri || uri.trim() === '') {
        return require('../../assets/placeholder.png');
      }
      return { uri };
    };

    return (
      <View style={styles.postCard}>
        <View style={styles.postHeader}>
          <Image 
            source={restaurant?.profile_pic 
              ? { uri: restaurant.profile_pic } 
              : require('../../assets/restonboardlogo.png')} 
            style={styles.postAvatar}
            defaultSource={require('../../assets/restonboardlogo.png')}
            onError={() => console.log('Profile image failed to load')}
          />
          <View>
            <Text style={styles.userName}>{item.userName}</Text>
            <Text style={styles.postTime}>{formatPostDate(item.timestamp)}</Text>
          </View>
        </View>
        <Text style={styles.postContent}>{item.content}</Text>
        {item.price && <Text style={styles.postPrice}>{item.price}</Text>}

        {/* Images Grid */}
        <View style={styles.imageContainer}>
          {displayImages.length === 0 ? (
            <Image 
              source={require('../../assets/placeholder.png')} 
              style={styles.singleImage}
              resizeMode="cover"
            />
          ) : displayImages.length === 1 ? (
            <Image 
              source={getImageSource(displayImages[0])} 
              style={styles.singleImage}
              defaultSource={require('../../assets/placeholder.png')}
              onError={() => console.log('Image failed to load:', displayImages[0])}
              resizeMode="cover"
            />
          ) : displayImages.length === 2 ? (
            <View style={styles.twoImages}>
              {displayImages.map((image, index) => (
                <Image 
                  key={index} 
                  source={getImageSource(image)} 
                  style={styles.imageHalf}
                  defaultSource={require('../../assets/placeholder.png')}
                  onError={() => console.log('Image failed to load:', image)}
                  resizeMode="cover"
                />
              ))}
            </View>
          ) : (
            <View style={styles.gridImages}>
              {displayImages.map((image, index) => (
                <Image 
                  key={index} 
                  source={getImageSource(image)} 
                  style={styles.imageGrid}
                  defaultSource={require('../../assets/placeholder.png')}
                  onError={() => console.log('Image failed to load:', image)}
                  resizeMode="cover"
                />
              ))}
            </View>
          )}
        </View>

        {/* Post Actions */}
        <View style={styles.postActions}>
          <TouchableOpacity>
            <Ionicons name="heart-outline" size={24} color="#666" />
          </TouchableOpacity>
          <TouchableOpacity>
            <Ionicons name="chatbubble-outline" size={24} color="#666" />
          </TouchableOpacity>
          <TouchableOpacity>
            <Ionicons name="share-outline" size={24} color="#666" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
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

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#3AA164" />
        <TextInput placeholder="Search" placeholderTextColor="#000" style={styles.searchInput} />
      </View>

      {/* Posts List */}
      {loading ? (
        <ActivityIndicator size="large" color="#32B768" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={posts}
          renderItem={renderPost}
          keyExtractor={(item) => item.id!}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Floating Button */}
      <TouchableOpacity
        style={styles.floatingButton}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="add" size={30} color="#fff" />
      </TouchableOpacity>

      {/* Post Modal */}
      <PostModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        userName={currentUser.name}
        onPostCreated={() => {
          // Refresh posts after creation
          cachedPosts = null;
          cachedRestaurants.clear();
          setLoading(true);
          const loadPosts = async () => {
            try {
              const fetchedPosts = await getPosts();
              setPosts(fetchedPosts);
              cachedPosts = fetchedPosts;

              // Fetch restaurant data for all posts
              const restaurantMap = new Map<string, Restaurant>();
              const uniqueRestaurantTags = [...new Set(fetchedPosts.map(post => post.restaurantTag).filter(Boolean))];
              
              await Promise.all(
                uniqueRestaurantTags.map(async (tag) => {
                  try {
                    const restaurant = await fetchRestaurantByUsername(tag);
                    if (restaurant) {
                      restaurantMap.set(tag, restaurant);
                      cachedRestaurants.set(tag, restaurant);
                    }
                  } catch (error) {
                    console.error(`Error fetching restaurant ${tag}:`, error);
                  }
                })
              );

              setRestaurants(new Map(restaurantMap));
            } catch (error) {
              console.error('Error loading posts:', error);
            } finally {
              setLoading(false);
            }
          };
          loadPosts();
        }}
      />

      {/* Bottom Navigation Bar */}
      <View style={styles.navigationBar}>
        <TouchableOpacity onPress={() => router.push("/")}>
          <Ionicons name="home" size={24} color="gray" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Chatbot/chatbot")}>
          <MaterialIcons name="smart-toy" size={24} color="gray" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Posts/Posting")}>
          <MaterialIcons name="event-note" size={30} color="green" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Customize/CustomHome")}>
          <Ionicons name="restaurant" size={24} color="gray" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Profile/profile")}>
          <Ionicons name="person-outline" size={24} color="gray" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  navigationBar: {
    height: 80,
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
  searchContainer: {
    flexDirection: 'row',
    backgroundColor: '#EAEAEA',
    margin: 16,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  searchInput: {
    color:'#000',
    marginLeft: 8,
    fontSize: 16,
    flex: 1,
  },
  postCard: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  postAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 8,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  postTime: {
    fontSize: 12,
    color: '#666',
  },
  postContent: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    color: '#333',
  },
  postPrice: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: 'bold',
    color: '#32B768',
  },
  imageContainer: {
    marginTop: 10,
  },
  singleImage: {
    width: '100%',
    height: 200,
    borderRadius: 10,
  },
  twoImages: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  imageHalf: {
    width: '48%',
    height: 150,
    borderRadius: 10,
  },
  gridImages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  imageGrid: {
    width: '32%',
    height: 100,
    borderRadius: 10,
    marginBottom: 5,
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
  },
  floatingButton: {
    position: 'absolute',
    bottom: 90, // Adjust this value to position the button above the navigation bar
    right: 20,
    backgroundColor: '#3AA164',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
});