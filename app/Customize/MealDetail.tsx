// app/meal_detail.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Image,
  FlatList,
  TouchableNativeFeedback,
  Modal,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { fetchRestaurants, Restaurant } from '../services/restaurantService';
import { createCustomRequest } from '../services/customRequestService';
import { useUser } from '../context/UserContext';

// ---------- INTERFACES ---------- //
interface Meal {
  idMeal?: string;
  strMeal?: string;
  strMealThumb?: string;
  strInstructions?: string;
  strCategory?: string;
  strTags?: string;
  // Additional keys for ingredients/measures
  [key: string]: any;
}

interface Ingredient {
  ingredient: string;
  measure: string;
}

interface DetailsScreenProps {
  mealId?: string; // Only the meal ID is passed via route params
  router: any;
  userName: string | null; // From UserContext
}

interface DetailsScreenState {
  data: Meal;
  isLoading: boolean;
  modalVisible: boolean;
  searchQuery: string;
  restaurants: Restaurant[];
  filteredRestaurants: Restaurant[];
  selectedRestaurants: string[];
  isLoadingRestaurants: boolean;
  isSendingRequest: boolean;
}

// ---------- CLASS COMPONENT ---------- //
class DetailsScreen extends React.Component<DetailsScreenProps, DetailsScreenState> {
  constructor(props: DetailsScreenProps) {
    super(props);
    this.state = {
      data: {},
      isLoading: true,
      modalVisible: false,
      searchQuery: '',
      restaurants: [],
      filteredRestaurants: [],
      selectedRestaurants: [],
      isLoadingRestaurants: false,
      isSendingRequest: false
    };
  }

  componentDidMount() {
    if (this.props.mealId) {
      this.getMeal(this.props.mealId);
    }
  }

  async getMeal(id: string) {
    try {
      console.log(`Fetching meal with ID: ${id}`);
      const response = await fetch(
        'https://www.themealdb.com/api/json/v1/1/lookup.php?i=' + id
      );
      const json = await response.json();
      console.log(`Meal data received:`, JSON.stringify(json, null, 2));
      if (json.meals && json.meals[0]) {
        console.log(`Meal thumbnail URL: ${json.meals[0].strMealThumb}`);
      } else {
        console.warn(`No meal data found for ID: ${id}`);
      }
      this.setState({ data: json.meals[0] || {}, isLoading: false });
    } catch (error) {
      console.error(`Error fetching meal with ID: ${id}`, error);
      this.setState({ isLoading: false });
    }
  }

  toggleModal = async () => {
    const { modalVisible } = this.state;
    
    if (!modalVisible) {
      // If we're opening the modal, fetch the restaurants
      this.setState({ isLoadingRestaurants: true });
      try {
        const restaurants = await fetchRestaurants();
        this.setState({ 
          restaurants, 
          filteredRestaurants: restaurants,
          modalVisible: true,
          isLoadingRestaurants: false 
        });
      } catch (error) {
        console.error("Error fetching restaurants:", error);
        this.setState({ isLoadingRestaurants: false });
      }
    } else {
      // If we're closing the modal, just toggle the visibility
      this.setState({ modalVisible: false });
    }
  }

  handleSearchChange = (text: string) => {
    const { restaurants } = this.state;
    this.setState({ searchQuery: text });
    
    // Filter restaurants based on search query
    if (text) {
      const filtered = restaurants.filter(restaurant => 
        restaurant.userName.toLowerCase().includes(text.toLowerCase()) ||
        restaurant.fullName.toLowerCase().includes(text.toLowerCase())
      );
      this.setState({ filteredRestaurants: filtered });
    } else {
      this.setState({ filteredRestaurants: restaurants });
    }
  }

  toggleRestaurantSelection = (restaurantUserName: string) => {
    this.setState(prevState => {
      const selectedRestaurants = [...prevState.selectedRestaurants];
      
      if (selectedRestaurants.includes(restaurantUserName)) {
        // Remove restaurant if already selected
        return {
          selectedRestaurants: selectedRestaurants.filter(name => name !== restaurantUserName)
        };
      } else {
        // Add restaurant if not selected
        return {
          selectedRestaurants: [...selectedRestaurants, restaurantUserName]
        };
      }
    });
  }

  handleSendRequest = async () => {
    const { selectedRestaurants, data } = this.state;
    const { userName } = this.props;
    
    if (!userName || userName === "") {
      Alert.alert("Login Required", "Please login to send requests.");
      return;
    }
    
    if (selectedRestaurants.length === 0) {
      Alert.alert("Selection Required", "Please select at least one restaurant");
      return;
    }
    
    this.setState({ isSendingRequest: true });
    
    try {
      // Create the custom request
      const requestId = await createCustomRequest({
        mealId: data.idMeal || '',
        mealName: data.strMeal || '',
        mealThumbnail: data.strMealThumb || '',
        customerUserName: userName,
        restaurantUserNames: selectedRestaurants
      });
      
      // Close the modal after sending
      this.setState({ 
        modalVisible: false, 
        selectedRestaurants: [],
        isSendingRequest: false 
      });
      
      // Show success message
      Alert.alert(
        "Request Sent",
        "Your request has been sent to the selected restaurants. You'll be notified when they respond.",
        [{ text: "OK" }]
      );
    } catch (error) {
      console.error('Error sending request:', error);
      this.setState({ isSendingRequest: false });
      
      Alert.alert(
        "Error",
        "There was a problem sending your request. Please try again.",
        [{ text: "OK" }]
      );
    }
  }

  render() {
    const { 
      data, 
      isLoading, 
      modalVisible, 
      searchQuery, 
      filteredRestaurants, 
      selectedRestaurants,
      isLoadingRestaurants,
      isSendingRequest
    } = this.state;
    
    const ingredients: Ingredient[] = [];

    for (let i = 1; i <= 20; i++) {
      const ing = data[`strIngredient${i}`];
      const mea = data[`strMeasure${i}`];
      if (ing && ing.trim() !== '' && mea && mea.trim() !== '') {
        ingredients.push({ ingredient: ing, measure: mea });
      }
    }

    return isLoading ? (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" />
      </View>
    ) : (
      <View style={{ flex: 1 }}>
        <CustomList>
          {/* Image Container with Back Button Overlay */}
          <View style={styles.imageContainer}>
            <Image
              source={{
                uri: data.strMealThumb,
                cache: 'default'
              }}
              style={styles.mealImage}
              onError={(e) => console.error("MealDetail image load error:", e.nativeEvent.error, data.strMealThumb)}
              defaultSource={require('../../assets/placeholder.png')}
            />
            <View style={styles.bottomOverlay} />
            <TouchableNativeFeedback
              onPress={() => this.props.router.back()}
              background={TouchableNativeFeedback.Ripple('#ffffff80', true)}
            >
              <View style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="white" />
              </View>
            </TouchableNativeFeedback>
          </View>

          {/* Meal Title, Category, Tags */}
          <View style={styles.mealInfoContainer}>
            <Text style={styles.mealTitle}>{data.strMeal}</Text>
            <Text style={styles.mealCategory}>Category: {data.strCategory}</Text>
            <Text style={styles.mealCategory}>Tags: {data.strTags}</Text>
          </View>

          {/* Ingredients List (Horizontal) */}
          <View>
            <FlatList
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.ingredientListContainer}
              horizontal
              data={ingredients}
              keyExtractor={(_, index) => `ingredient-${index}`}
              renderItem={({ item }) => (
                <View style={styles.ingredientCard}>
                  <Text numberOfLines={1}>{item.ingredient}</Text>
                  <Text numberOfLines={1}>{item.measure}</Text>
                </View>
              )}
            />
          </View>

          {/* Instructions */}
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>Instructions:</Text>
            <Text style={styles.instructionsText}>{data.strInstructions}</Text>
          </View>
        </CustomList>

        {/* Floating Request Button */}
        <TouchableOpacity 
          style={styles.floatingButton}
          onPress={this.toggleModal}
        >
          <Ionicons name="restaurant" size={24} color="white" />
          <Text style={styles.buttonText}>Request Meal</Text>
        </TouchableOpacity>

        {/* Modal for Meal Request */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={this.toggleModal}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <KeyboardAvoidingView style={styles.modalContainer} behavior="padding">
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Request Meal</Text>
                  <TouchableOpacity onPress={this.toggleModal}>
                    <Ionicons name="close" size={24} color="#000" />
                  </TouchableOpacity>
                </View>
                
                {/* Search Bar */}
                <View style={styles.searchContainer}>
                  <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search restaurants..."
                    placeholderTextColor="#000"
                    value={searchQuery}
                    onChangeText={this.handleSearchChange}
                  />
                </View>

                {/* Selected Count */}
                {selectedRestaurants.length > 0 && (
                  <View style={styles.selectedCountContainer}>
                    <Text style={styles.selectedCountText}>
                      {selectedRestaurants.length} restaurant{selectedRestaurants.length > 1 ? 's' : ''} selected
                    </Text>
                  </View>
                )}

                {/* Restaurant List */}
                {isLoadingRestaurants ? (
                  <View style={styles.restaurantLoaderContainer}>
                    <ActivityIndicator size="large" color="#32B768" />
                  </View>
                ) : (
                  <>
                    <FlatList
                      data={filteredRestaurants}
                      keyExtractor={(item) => item.userName}
                      renderItem={({ item }) => (
                        <View style={styles.restaurantItem}>
                          <Image
                            source={item.profile_pic ? { uri: item.profile_pic } : require('../../assets/masalawala.png')}
                            style={styles.restaurantThumbnail}
                          />
                          <View style={styles.restaurantDetails}>
                            <Text style={styles.restaurantName}>{item.userName}</Text>
                            <Text style={styles.restaurantLocation}>{item.location}</Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => this.toggleRestaurantSelection(item.userName)}
                            style={styles.checkboxContainer}
                          >
                            <View style={[
                              styles.checkbox,
                              selectedRestaurants.includes(item.userName) && styles.checkboxSelected
                            ]}>
                              {selectedRestaurants.includes(item.userName) && (
                                <Ionicons name="checkmark" size={16} color="white" />
                              )}
                            </View>
                          </TouchableOpacity>
                        </View>
                      )}
                      style={styles.restaurantList}
                    />
                    
                    {/* Send Request Button */}
                    <TouchableOpacity 
                      style={[
                        styles.sendRequestButton, 
                        (selectedRestaurants.length === 0 || isSendingRequest) && styles.sendRequestButtonDisabled
                      ]}
                      disabled={selectedRestaurants.length === 0 || isSendingRequest}
                      onPress={this.handleSendRequest}
                    >
                      {isSendingRequest ? (
                        <ActivityIndicator size="small" color="white" />
                      ) : (
                        <Text style={styles.sendRequestButtonText}>
                          Send Request{selectedRestaurants.length > 0 ? ` to ${selectedRestaurants.length} Restaurant${selectedRestaurants.length > 1 ? 's' : ''}` : ''}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </Modal>
      </View>
    );
  }
}

// ---------- WRAPPER FOR EXPO ROUTER ---------- //
const DetailsScreenWithParams = () => {
  const { mealId } = useLocalSearchParams();
  const router = useRouter();
  const { name } = useUser(); // Get the user name from context
  
  return <DetailsScreen mealId={mealId as string} router={router} userName={name} />;
};

// ---------- CUSTOM LIST COMPONENT ---------- //
interface CustomListProps {
  children: React.ReactNode;
}
const CustomList: React.FC<CustomListProps> = ({ children }) => {
  return (
    <FlatList
      data={[]}
      keyExtractor={() => 'key'}
      renderItem={null}
      ListHeaderComponent={<>{children}</>}
    />
  );
};

// ---------- STYLES ---------- //
const styles = StyleSheet.create({
  loaderContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center'
  },
  imageContainer: {
    position: 'relative'
  },
  mealImage: {
    width: '100%',
    height: undefined,
    aspectRatio: 1.1
  },
  bottomOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'white',
    height: 30,
    alignSelf: 'flex-end',
    borderTopStartRadius: 30,
    borderTopEndRadius: 30
  },
  backButton: {
    position: 'absolute',
    top: 40,
    left: 20,
    backgroundColor: '#00000080',
    padding: 10,
    borderRadius: 30
  },
  mealInfoContainer: {
    paddingHorizontal: 20,
    marginTop: 10
  },
  mealTitle: {
    fontSize: 24,
    color: 'black',
    fontWeight: 'bold'
  },
  mealCategory: {
    fontSize: 16,
    marginTop: 4
  },
  ingredientListContainer: {
    paddingHorizontal: 18,
    paddingVertical: 20
  },
  ingredientCard: {
    width: 150,
    paddingVertical: 5,
    paddingHorizontal: 2,
    borderColor: '#C5C5C5',
    borderWidth: 1,
    borderRadius: 12,
    marginHorizontal: 6,
    alignItems: 'center'
  },
  instructionsContainer: {
    paddingHorizontal: 20,
    marginBottom: 20
  },
  instructionsTitle: {
    fontSize: 21,
    color: 'black',
    marginBottom: 10
  },
  instructionsText: {
    fontSize: 16,
    lineHeight: 22
  },
  floatingButton: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    backgroundColor: '#32B768',
    borderRadius: 50,
    padding: 15,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    flexDirection: 'row',
    alignItems: 'center'
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    marginLeft: 5
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)'
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold'
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    padding: 10,
    marginBottom: 15
  },
  searchIcon: {
    marginRight: 10
  },
  searchInput: {
    flex: 1,
    height: 40,
    color: '#000'
  },
  restaurantLoaderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20
  },
  restaurantList: {
    maxHeight: '60%' // Reduced to make room for the button
  },
  restaurantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  restaurantThumbnail: {
    width: 50,
    height: 50,
    borderRadius: 25
  },
  restaurantDetails: {
    flex: 1,
    marginLeft: 12
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: 'bold'
  },
  restaurantLocation: {
    fontSize: 14,
    color: '#666',
    marginTop: 4
  },
  checkboxContainer: {
    padding: 10
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#32B768',
    alignItems: 'center',
    justifyContent: 'center'
  },
  checkboxSelected: {
    backgroundColor: '#32B768'
  },
  selectedCountContainer: {
    backgroundColor: '#f0f8f4',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15
  },
  selectedCountText: {
    color: '#32B768',
    fontWeight: 'bold',
    textAlign: 'center'
  },
  sendRequestButton: {
    backgroundColor: '#32B768',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10
  },
  sendRequestButtonDisabled: {
    backgroundColor: '#a0d7b3',
    opacity: 0.7
  },
  sendRequestButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16
  }
});

export default DetailsScreenWithParams;
