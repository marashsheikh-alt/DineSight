import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  View, Text, TextInput, Image, TouchableOpacity, FlatList, 
  StyleSheet, ActivityIndicator, ScrollView, Modal, RefreshControl
} from 'react-native';
import { Ionicons, MaterialIcons, Feather, FontAwesome5 } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import PostModal from '../components/PostModal';
import { getPosts, Post } from '../services/postService';
import { useUser } from "../context/UserContext";
import { useClerk } from "@clerk/clerk-expo";
import { getRestaurantDetails, Restaurant } from "../services/resprofileService";
import AdminNavBar from '../components/AdminNavBar';
import { restaurantCache, postsCache } from '../utils/cacheManager';
import logger from '../utils/logger';

export default function HomeScreen() {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const router = useRouter();
  const { signOut } = useClerk();
  const [posts, setPosts] = useState<Post[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const { name } = useUser();
  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleLogout = async () => {
    try {
      // Perform logout - AuthGuard will automatically redirect to sign-in
      await signOut();
      console.log("User signed out successfully");
      // No need to manually navigate - AuthGuard will handle redirect
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  // Memoized fetch functions to prevent recreating them on every render
  const fetchRestaurant = useCallback(async () => {
    if (!name) {
      logger.error("❌ FETCH: No name provided in UserContext");
      console.error("Cannot fetch restaurant: name is null or undefined");
      return null;
    }
    
    logger.log("🔄 FETCH: Loading restaurant data from server for", name);
    const result = await restaurantCache.getOrSet(name, async () => {
      return await getRestaurantDetails(name);
    });
    
    if (!result) {
      logger.error(`❌ FETCH: No restaurant found for username: ${name}`);
      console.error(`Restaurant document not found in Firestore for: ${name}`);
      console.log("This might mean:");
      console.log("1. The restaurant profile hasn't been created yet");
      console.log("2. The username doesn't match the Firestore document ID");
      console.log("3. There's a permissions issue with Firestore");
    } else {
      logger.log(`✅ FETCH: Successfully loaded restaurant data for ${name}`);
    }
    
    return result;
  }, [name]);

  const loadPosts = useCallback(async () => {
    if (!name) return [];
    
    return await postsCache.getOrSet(name, async () => {
      logger.log("🔄 FETCH: Loading posts for", name);
      try {
        const fetchedPosts = await getPosts();
        // Randomize the order for more variety
        const filteredPosts = fetchedPosts
          .filter(post => post.userName === name)
          .sort(() => Math.random() - 0.5); // Simple randomization
        
        logger.log(`🔄 POSTS: Found ${filteredPosts.length} posts for ${name}`);
        return filteredPosts;
      } catch (error) {
        logger.error('Error loading posts:', error);
        return [];
      }
    });
  }, [name]);

  // Initial data loading
  useEffect(() => {
    let isMounted = true;
    
    const loadInitialData = async () => {
      setLoading(true);
      
      try {
        // Load data in parallel
        const [restaurantData, postsData] = await Promise.all([
          fetchRestaurant(),
          loadPosts()
        ]);
        
        // Only update state if component is still mounted
        if (isMounted) {
          if (restaurantData) setRestaurant(restaurantData);
          if (postsData) setPosts(postsData);
        }
      } catch (error) {
        console.error('Error loading initial data:', error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    
    loadInitialData();
    
    // Cleanup function
    return () => {
      isMounted = false;
    };
  }, [fetchRestaurant, loadPosts]);

  // Track if this is the first mount to avoid double loading
  const isFirstMount = useRef(true);


    const refreshData = useCallback(async () => {
    setRefreshing(true);
    
    try {
      // Clear caches to force fresh data
      restaurantCache.clear(name || '');
      postsCache.clear(name || '');
      
      const [restaurantData, postsData] = await Promise.all([
        fetchRestaurant(),
        loadPosts()
      ]);
      
      if (restaurantData) setRestaurant(restaurantData);
      if (postsData) setPosts(postsData);
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  }, [fetchRestaurant, loadPosts, name]);

  // Refresh data when screen comes into focus (e.g., returning from edit profile)
  useFocusEffect(
    useCallback(() => {
      // Skip refresh on initial mount (handled by useEffect above)
      if (isFirstMount.current) {
        isFirstMount.current = false;
        return;
      }
      
      // Clear cache and refresh when screen is focused (returning from another screen)
      restaurantCache.clear(name || '');
      refreshData();
    }, [refreshData, name])
  );

  // Function to refresh data (could be triggered by pull-to-refresh)

  
  const closeMenu = () => {
    setMenuVisible(false);
  };

  // Handle image preview - show full screen modal when an image is tapped
  const handleImagePress = (imageUri: string) => {
    setSelectedImage(imageUri);
  };
  
  const closeImagePreview = () => {
    setSelectedImage(null);
  };

  const renderPost = ({ item }: { item: Post }) => {
    return (
      <View style={styles.postCard}>
        <View style={styles.postHeader}>
          <Image source={{uri:restaurant?.profilePic}} style={styles.postAvatar} />
          <View>
            <Text style={styles.userName}>{item.userName}</Text>
            <Text style={styles.postTime}>{new Date(item.timestamp).toLocaleDateString()}</Text>
          </View>
        </View>
        <Text style={styles.postContent}>{item.content}</Text>
        {item.price && <Text style={styles.postPrice}>{item.price}</Text>}

        {/* Images Grid */}
        <View style={styles.imageContainer}>
          {item.images && item.images.length > 0 ? (
            item.images.length === 1 ? (
              <Image 
                source={{ uri: item.images[0] }} 
                style={styles.singleImage} 
                defaultSource={require('../../assets/placeholder.png')}
              />
            ) : item.images.length === 2 ? (
              <View style={styles.twoImages}>
                {item.images.map((image, index) => (
                  <Image 
                    key={index} 
                    source={{ uri: image }} 
                    style={styles.imageHalf}
                    defaultSource={require('../../assets/placeholder.png')}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.gridImages}>
                {item.images.map((image, index) => (
                  <Image 
                    key={index} 
                    source={{ uri: image }} 
                    style={styles.imageGrid}
                    defaultSource={require('../../assets/placeholder.png')}
                  />
                ))}
              </View>
            )
          ) : null}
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
    <View style={styles.container}>
      {/* Image Preview Modal */}
      <Modal
        visible={!!selectedImage}
        transparent={true}
        animationType="fade"
        onRequestClose={closeImagePreview}
      >
        <View style={styles.imagePreviewContainer}>
          <TouchableOpacity 
            style={styles.closeButton} 
            onPress={closeImagePreview}
          >
            <Ionicons name="close" size={30} color="#fff" />
          </TouchableOpacity>
          {selectedImage && (
            <Image
              source={{ uri: selectedImage }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>

      <ScrollView 
        contentContainerStyle={styles.scrollContainer} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshData}
            colors={["#32B768"]}
            tintColor="#32B768"
          />
        }
      >
        
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#32B768" />
          <Text style={styles.loadingText}>Loading your profile...</Text>
        </View>
      ) : restaurant ? (
        <>
          {/* Cover Image */}
          <TouchableOpacity 
            style={styles.coverContainer} 
            onPress={() => restaurant.coverPic ? handleImagePress(restaurant.coverPic) : null}
          >
            {restaurant.coverPic ? (
              <Image 
                source={{ uri: restaurant.coverPic }} 
                style={styles.coverImage}
                defaultSource={require('../../assets/cover-placeholder.png')}
              />
            ) : (
              <View style={styles.coverPlaceholder}>
                <Ionicons name="image-outline" size={50} color="gray" />
                <Text style={styles.placeholderText}>Add Cover Photo</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Avatar */}
          <View style={styles.avatarContainer}>
            <TouchableOpacity onPress={() => restaurant.profilePic ? handleImagePress(restaurant.profilePic) : null}>
              {restaurant.profilePic ? (
                <Image 
                  source={{ uri: restaurant.profilePic }} 
                  style={styles.avatarImage}
                  defaultSource={require('../../assets/avatar-placeholder.png')}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person-outline" size={50} color="gray" />
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Main Info */}
          <View style={styles.infoContainer}>
            <Text style={styles.restaurantName}>{restaurant.fullName || name || "Restaurant"}</Text>
            {restaurant.contactNumber ? (
              <Text style={styles.contactText}>📞 {restaurant.contactNumber}</Text>
            ) : (
              <Text style={styles.contactTextPlaceholder}>📞 Add contact number</Text>
            )}
            {restaurant.location ? (
              <Text style={styles.contactText}>📍 {restaurant.location}</Text>
            ) : (
              <Text style={styles.contactTextPlaceholder}>📍 Add location</Text>
            )}
            {restaurant.aboutUs ? (
              <Text style={styles.description}>{restaurant.aboutUs}</Text>
            ) : (
              <Text style={styles.descriptionPlaceholder}>Add a description about your restaurant</Text>
            )}
            {(!restaurant.contactNumber || !restaurant.location || !restaurant.aboutUs) && (
              <TouchableOpacity
                style={styles.setupButton}
                onPress={() => {
                  router.push({
                    pathname: "/Admin/editprofile",
                    params: {
                      profile_pic: restaurant.profilePic,
                      cover_pic: restaurant.coverPic,
                      userName: restaurant.userName,
                    },
                  });
                }}
              >
                <Text style={styles.setupButtonText}>Complete Your Profile</Text>
              </TouchableOpacity>
            )}
          </View>
        </>
      ) : (
        <View style={styles.errorContainer}>
          <Ionicons name="restaurant-outline" size={60} color="#CCCCCC" style={{ marginBottom: 20 }} />
          <Text style={styles.errorText}>Could not load restaurant profile</Text>
          <Text style={styles.errorSubtext}>
            {name 
              ? `No restaurant profile found for "${name}". Please create your profile first.`
              : "Please ensure you're logged in with a restaurant account."}
          </Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={refreshData}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
          {name && (
            <TouchableOpacity 
              style={styles.createProfileButton}
              onPress={() => {
                router.push({
                  pathname: "/Admin/editprofile",
                  params: {
                    userName: name,
                  },
                });
              }}
            >
              <Text style={styles.createProfileButtonText}>Create Profile</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

         {/* three lines Button */}
      <TouchableOpacity style={styles.hamburgerButton} onPress={() => setMenuVisible(true)}>
        <Ionicons name="menu" size={20} color="white" />
      </TouchableOpacity>
        {/* Hamburger Menu Modal */}
        <Modal
          transparent={true}
          visible={menuVisible}
          onRequestClose={closeMenu}
          animationType="slide"
        >
          <TouchableOpacity
            style={styles.overlay}
            activeOpacity={1}
            onPress={closeMenu}
          >
            <View style={styles.dropdown}>
              <TouchableOpacity 
                style={styles.item} 
                onPress={() => {
                  closeMenu();
                  router.push({
                    pathname: "/Admin/editprofile",
                    params: {
                      profile_pic: restaurant?.profilePic,  // Ensure correct casing
                      cover_pic: restaurant?.coverPic, 
                      userName: restaurant?.userName,
                    },
                  });
                }}
              >
                <Text style={styles.text}>Edit Profile</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.item}
                onPress={() => {
                  closeMenu();
                  router.push("/Admin/CustomRequests");
                }}
              >
                <Text style={styles.text}>Custom Meal Requests</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.item}
                onPress={() => {
                  closeMenu();
                  router.push("/Admin/MenuManagement");
                }}
              >
                <Text style={styles.text}>Manage Menu</Text>
              </TouchableOpacity>
              
              {/* <TouchableOpacity
                style={styles.item}
                onPress={() => {
                  closeMenu();
                  router.push("/Admin/PopulateData");
                }}
              >
                <Text style={styles.text}>Populate Sample Data</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.item}
                onPress={() => {
                  closeMenu();
                  router.push("/Admin/ImportData");
                }}
              >
                <Text style={styles.text}>Import Firestore Data</Text>
              </TouchableOpacity> */}
              
              <TouchableOpacity
                style={styles.item}
                onPress={() => {
                  closeMenu();
                  router.push('/Admin/test-notifications');
                }}
              >
                <Text style={styles.text}>Test Notifications</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.item}
                onPress={() => {
                  closeMenu();
                  handleLogout();
                }}
              >
                <Text style={styles.text}>Logout</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
    
        {/* Posts Section */}
        <View style={styles.postsContainer}>
          {loading ? (
            <ActivityIndicator size="large" color="#32B768" style={{ marginTop: 20 }} />
          ) : posts.length > 0 ? (
            <FlatList
              data={posts}
              renderItem={renderPost}
              keyExtractor={(item) => item.id || Math.random().toString()}
              showsVerticalScrollIndicator={false}
              scrollEnabled={false} // Prevents FlatList from interfering with ScrollView
              initialNumToRender={3}
              maxToRenderPerBatch={5}
              windowSize={5}
              removeClippedSubviews={true}
            />
          ) : (
            <View style={styles.emptyPostsContainer}>
              <Ionicons name="fast-food-outline" size={60} color="#CCCCCC" />
              <Text style={styles.emptyPostsText}>No posts yet</Text>
              <Text style={styles.emptyPostsSubtext}>Share your delicious meals with customers</Text>
              <TouchableOpacity
                style={styles.createPostButton}
                onPress={() => setModalVisible(true)}
              >
                <Text style={styles.createPostButtonText}>Create Your First Post</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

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
        userName={name || ''}
        onPostCreated={() => {
          // Refresh posts after creation
          postsCache.clear(name || '');
          loadPosts();
        }}
      />

      {/* Bottom Navigation Bar */}
      <AdminNavBar />
    </View>
  );
}

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F6F6',
    marginTop: 50,
  },
  scrollContainer: {
    paddingBottom: 80, // Prevents content from overlapping with bottom navbar
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent'
  },
  dropdown: {
    position: "absolute",
    top: 80, // Adjust position below the button
    right: 15,
    backgroundColor: "rgb(180, 215, 190)",
    padding: 10,
    borderRadius: 5,
    elevation: 5,
    width: 150,
  },
  item: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#ddd" },
  text: { fontSize: 16, textAlign: "left" },
  coverContainer: {
    width: '100%',
    height: 220,
    backgroundColor: '#ccc',
    overflow: 'hidden',
  },
  coverImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  avatarContainer: {
    alignItems: 'center',
    marginTop: -50,
  },
  avatarImage: {
    width: 140,
    height: 140,
    marginBottom: -16,
    borderRadius: 70,
    borderWidth: 3,
    borderColor: '#fff',
  },
  hamburgerButton: {
    position: 'absolute',
    top: 20,
    right: 15,
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 5,
    borderRadius: 10,
  },
  infoContainer: {
    alignItems: 'center',
    padding: 16,
  },
  restaurantName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 8,
  },
  contactText: {
    fontSize: 15,
    color: '#555',
    marginTop: 4,
  },
  description: {
    fontSize: 14,
    color: '#444',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
  },
  postsContainer: {
    flex: 1,
    marginTop: 20,
    paddingBottom: 20,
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
  floatingButton: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    backgroundColor: '#3AA164',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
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
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minHeight: 300,
    padding: 20,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
    color: '#333',
  },
  errorSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
  },
  retryButton: {
    padding: 12,
    backgroundColor: '#3AA164',
    borderRadius: 8,
    marginBottom: 10,
    minWidth: 120,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  createProfileButton: {
    padding: 12,
    backgroundColor: '#32B768',
    borderRadius: 8,
    minWidth: 120,
  },
  createProfileButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  emptyPostsContainer: {
    alignItems: 'center',
    padding: 30,
    marginTop: 20,
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    marginHorizontal: 16,
  },
  emptyPostsText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    color: '#333',
  },
  emptyPostsSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  createPostButton: {
    backgroundColor: '#32B768',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  createPostButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  imagePreviewContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: '100%',
    height: '80%',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 5,
  },
  coverPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarPlaceholder: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  placeholderText: {
    color: 'gray',
    marginTop: 10,
    fontSize: 14,
  },
  contactTextPlaceholder: {
    fontSize: 15,
    color: '#999',
    marginTop: 4,
    fontStyle: 'italic',
  },
  descriptionPlaceholder: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  setupButton: {
    backgroundColor: '#32B768',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 20,
  },
  setupButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
