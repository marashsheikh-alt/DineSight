import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  TouchableNativeFeedback,
  TextInput,
  StatusBar,
  Image,
  Modal,
  TouchableOpacity,
  SafeAreaView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// ------------------------------------
// 1) Interfaces
// ------------------------------------
interface MealCategory {
  idCategory: string;
  strCategory: string;
  strCategoryThumb: string;
}

interface Meal {
  idMeal: string;
  strMeal: string;
  strMealThumb: string;
  strInstructions: string;
}

interface IngredientItem {
  idIngredient?: string;
  strIngredient: string;
  strDescription?: string;
  strType?: string;
  // TheMealDB returns an object with { strIngredient, ... }
}

interface HomeScreenState {
  mealCategories: MealCategory[];
  trandingMeals: Meal[];
  isLoading: boolean;
  listheading: string;
  isIngredientModalVisible: boolean; // <-- controls modal visibility
  selectedIngredients: string[];     // <-- store selected ingredient names
}

// ------------------------------------
// 2) HomeScreen Class
// ------------------------------------
class HomeScreen extends React.Component<{ router: any }, HomeScreenState> {
  private textInput: TextInput | null = null;
  private searchKeyword: string = '';
  // Static cache to persist data between component instances
  private static cachedState: HomeScreenState | null = null;

  constructor(props: { router: any }) {
    super(props);
    this.state = HomeScreen.cachedState || {
      mealCategories: [],
      trandingMeals: [],
      isLoading: true,
      listheading: 'Trending',
      isIngredientModalVisible: false,
      selectedIngredients: []
    };
  }

  componentDidMount() {
    // Only fetch data if we don't have cached data or if trending meals are empty
    if (!HomeScreen.cachedState || this.state.trandingMeals.length === 0) {
      this.setState({ mealCategories: [], trandingMeals: [], isLoading: true });
      this.getRandomMeal();
    } else {
      // If we already have data, just use the cached state
      console.log("Using cached data instead of fetching again");
    }
  }

  componentWillUnmount() {
    // Save current state to cache before unmounting
    HomeScreen.cachedState = { ...this.state };
  }

  // ------------------------------------
  // 2.1) Fetch Random Meals
  // ------------------------------------
  async getRandomMeal() {
    let tempTrandingMeals: Meal[] = [];
    try {
      console.log("Fetching meal categories and random meals...");
      // fetching categories
      const categoryRes = await fetch('https://www.themealdb.com/api/json/v1/1/categories.php');
      const categoryJson = await categoryRes.json();
      this.setState({ mealCategories: categoryJson.categories });
      console.log(`Fetched ${categoryJson.categories.length} meal categories`);

      // fetching trending meals
      for (let i = 0; i < 10; i++) {
        const response = await fetch('https://www.themealdb.com/api/json/v1/1/random.php');
        const json = await response.json();
        if (json.meals && json.meals[0]) {
          console.log(`Random meal ${i+1} - ID: ${json.meals[0].idMeal}, Thumbnail: ${json.meals[0].strMealThumb}`);
        tempTrandingMeals.push(json.meals[0]);
        }
      }

      // Remove duplicates if any
      const uniqueMeals = [...new Set(tempTrandingMeals)];
      this.setState({ trandingMeals: uniqueMeals });
      console.log(`Added ${uniqueMeals.length} unique random meals`);
    } catch (error) {
      console.error("Error fetching random meals:", error);
    } finally {
      this.setState({ isLoading: false });
    }
  }

  // ------------------------------------
  // 2.2) Fetch Searched Meals
  // ------------------------------------
  async fetchSearchedMeals(keyword: string) {
    if (!keyword) return;
    try {
      this.setState({ isLoading: true });
      const searchRes = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${keyword}`);
      const searchJson = await searchRes.json();
      this.setState({ listheading: keyword });

      if (searchJson.meals) {
        this.setState({ trandingMeals: searchJson.meals });
      } else {
        this.setState({ trandingMeals: [] });
        this.setState({ listheading: 'Meals not Found' });
      }
    } catch (error) {
      console.log(error);
    } finally {
      this.setState({ isLoading: false });
    }
  }

  // ------------------------------------
  // 2.3) Fetch Category Meals
  // ------------------------------------
  async fetchCategoryMeals(categoryName: string) {
    if (!categoryName) return;
    try {
      const categoryRes = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${categoryName}`);
      const categoryJson = await categoryRes.json();

      if (categoryJson.meals) {
        // For each meal from the filter API, fetch full details using lookup API
        const fullMeals = await Promise.all(
          categoryJson.meals.map(async (meal: any) => {
            const lookupResponse = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${meal.idMeal}`);
            const lookupJson = await lookupResponse.json();
            return lookupJson.meals[0];
          })
        );

        // Update trending meals with full details and update heading
        this.setState({
          trandingMeals: fullMeals,
          listheading: categoryName
        });
      } else {
        this.setState({ trandingMeals: [], listheading: 'Category not Found' });
      }
    } catch (error) {
      console.log(error);
    } finally {
      this.setState({ isLoading: false });
    }
  }

  // ------------------------------------
  // 2.4) Search filter callback
  // ------------------------------------
  searchFilterFunction = (text: string) => {
    this.searchKeyword = text;
  };

  // ------------------------------------
  // 2.5) Show/hide modal
  // ------------------------------------
  openIngredientModal = () => {
    this.setState({ isIngredientModalVisible: true });
  };
  closeIngredientModal = () => {
    this.setState({ isIngredientModalVisible: false });
  };

  // This callback is triggered when the user finalizes the selection
  // in the modal. We'll store the selected ingredients in this component's state.
  handleIngredientsSelected = async (selectedList: string[]) => {
    // Store the selected ingredients and show a loader
    this.setState({ selectedIngredients: selectedList, isLoading: true }, async () => {
      try {
        // For simplicity, we only use the first selected ingredient
        const firstIngredient = selectedList[0];
        if (firstIngredient) {
          const response = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${firstIngredient}`);
          const json = await response.json();
    
          if (json.meals) {
            // For each meal from the filter API, fetch full details using lookup API
            const fullMeals = await Promise.all(
              json.meals.map(async (meal: any) => {
                const lookupResponse = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${meal.idMeal}`);
                const lookupJson = await lookupResponse.json();
                return lookupJson.meals[0];
              })
            );
    
            // Update trending meals with full details and update heading
            this.setState({
              trandingMeals: fullMeals,
              listheading: firstIngredient
            });
          } else {
            // No meals found for that ingredient
            this.setState({
              trandingMeals: [],
              listheading: 'No Meals Found'
            });
          }
        }
      } catch (error) {
        console.log(error);
      } finally {
        // Close modal and hide loader
        this.closeIngredientModal();
        this.setState({ isLoading: false });
      }
    });
  };
  
  

  // ------------------------------------
  // 2.6) Render
  // ------------------------------------
  render() {
    const { mealCategories, trandingMeals, isLoading, listheading, isIngredientModalVisible } =
      this.state;

    return isLoading ? (
      <View style={styles.loaderContainer}>
        <StatusBar translucent backgroundColor="#ffffff" barStyle="dark-content" />
        <ActivityIndicator size="large" />
      </View>
    ) : (
      <View style={styles.mainContainer}>
        <StatusBar translucent backgroundColor="#ffffff" barStyle="dark-content" />

        {/* Main List (Wrapped in a custom FlatList approach) */}
        <CustomList>
          {/* Header */}
          <View style={styles.headerContainer}>
            {/* Back Button */}
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => this.props.router.back()}
            >
              <Ionicons name="chevron-back" size={28} color="#333" />
            </TouchableOpacity>
            
            <View style={styles.headerTextContainer}>
              <Text style={styles.headerTitle}>
                Your Meal, <Text style={{ color: '#3AA164' }}>Your Way</Text>
              </Text>
              <Text style={styles.headerSubtitle}>Craft Your Culinary Experience</Text>
            </View>
          </View>

          {/* Search Row */}
          <View style={{ flexDirection: 'row', backgroundColor: '#ffffff' }}>
            <View style={styles.searchBox}>
              <TextInput
                ref={(input) => {
                  this.textInput = input;
                }}
                style={styles.searchTextInput}
                onChangeText={this.searchFilterFunction}
                underlineColorAndroid="transparent"
                placeholder="Search"
                placeholderTextColor="#000"
              />
            </View>
            <TouchableNativeFeedback
              background={TouchableNativeFeedback.Ripple('#00000040', false)}
              useForeground={true}
              onPress={() => {
                if (this.searchKeyword === '') return;
                this.fetchSearchedMeals(this.searchKeyword);
                this.textInput?.clear();
              }}
            >
              <View style={styles.searchButton}>
                <Ionicons name="search-outline" size={25} color="white" />
              </View>
            </TouchableNativeFeedback>
          </View>

          {/* Button to open the Ingredient Modal */}
          <TouchableNativeFeedback onPress={this.openIngredientModal}>
            <View style={styles.ingredientSearchButton}>
              <Text style={styles.ingredientSearchButtonText}>Search by Ingredients</Text>
            </View>
          </TouchableNativeFeedback>

          {/* Meal Categories (Horizontal List) */}
          <View style={{ backgroundColor: '#ffffff' }}>
            <FlatList
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryListContainer}
              horizontal
              data={mealCategories}
              style={{ backgroundColor: '#ffffff' }}
              keyExtractor={(item, index) => item.idCategory + index}
              renderItem={({ item }) => (
                <TouchableNativeFeedback
                  background={TouchableNativeFeedback.Ripple('#00000040', false)}
                  useForeground={true}
                  onPress={() => {
                    this.fetchCategoryMeals(item.strCategory);
                  }}
                >
                  <View style={styles.categoryItem}>
                    <Image
                      source={{
                        uri: item.strCategoryThumb,
                        cache: 'default'
                      }}
                      style={styles.categoryImage}
                    />
                    <View style={styles.categoryLabelContainer}>
                      <Text numberOfLines={1} ellipsizeMode="tail" style={styles.categoryLabel}>
                        {item.strCategory}
                      </Text>
                    </View>
                  </View>
                </TouchableNativeFeedback>
              )}
            />
          </View>

          {/* 'Trending' Meals (First Half, Horizontal) */}
          <View style={{ backgroundColor: '#ffffff' }}>
            <Text style={styles.sectionTitle}>{listheading}</Text>
            <FlatList
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              style={{ backgroundColor: '#ffffff' }}
              contentContainerStyle={styles.trandingListContainer}
              horizontal
              data={trandingMeals.slice(0, 5)}
              keyExtractor={(item, index) => item.idMeal + index}
              renderItem={({ item }) => (
                <TouchableNativeFeedback
                  background={TouchableNativeFeedback.Ripple('#00000040', false)}
                  useForeground={true}
                  onPress={() =>
                    this.props.router.push({
                      pathname: '/Customize/MealDetail',
                      params: { mealId: item.idMeal }
                    })
                  }
                >
                  <View style={styles.trandingItem}>
                    <Image
                      source={{
                        uri: item.strMealThumb,
                        cache: 'default'
                      }}
                      style={styles.trandingImage}
                      onError={(e) => console.error("Image load error:", e.nativeEvent.error, item.strMealThumb)}
                      defaultSource={require('../../assets/placeholder.png')}
                    />
                    <View style={styles.trandingLabelContainer}>
                      <Text numberOfLines={1} ellipsizeMode="tail" style={styles.trandingLabel}>
                        {item.strMeal}
                      </Text>
                    </View>
                  </View>
                </TouchableNativeFeedback>
              )}
            />
          </View>

          {/* Remaining 'Trending' Meals (Second Half, Vertical) */}
          <View style={{ paddingBottom: 20, backgroundColor: '#ffffff' }}>
            <FlatList
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.secondTrandingContainer}
              style={{ backgroundColor: '#ffffff' }}
              data={trandingMeals.slice(5, 10)}
              keyExtractor={(item, index) => item.idMeal + index}
              renderItem={({ item }) => (
                <TouchableNativeFeedback
                  background={TouchableNativeFeedback.Ripple('#00000040', false)}
                  useForeground={true}
                  onPress={() =>
                    this.props.router.push({
                      pathname: '/Customize/MealDetail',
                      params: { mealId: item.idMeal }
                    })
                  }
                >
                  <View style={styles.verticalTrandingItem}>
                    <View style={styles.verticalTrandingTextContainer}>
                      <Text numberOfLines={2} ellipsizeMode="tail" style={styles.verticalTrandingTitle}>
                        {item.strMeal}
                      </Text>
                      <Text numberOfLines={3} ellipsizeMode="tail">
                        {item.strInstructions}
                      </Text>
                    </View>
                    <View style={styles.verticalTrandingImageContainer}>
                      <Image
                        source={{
                          uri: item.strMealThumb,
                          cache: 'default'
                        }}
                        style={styles.verticalTrandingImage}
                      />
                    </View>
                  </View>
                </TouchableNativeFeedback>
              )}
            />
          </View>
        </CustomList>

        {/* 3) The Ingredients Modal */}
        {isIngredientModalVisible && (
          <IngredientsModal
            onClose={this.handleIngredientsSelected}
            onRequestClose={this.closeIngredientModal}
          />
        )}
      </View>
    );
  }
}

// ------------------------------------
// 4) A separate functional component for the Modal
// ------------------------------------
interface IngredientsModalProps {
  onClose: (selectedList: string[]) => void;
  onRequestClose: () => void;
}

const IngredientsModal: React.FC<IngredientsModalProps> = ({ onClose, onRequestClose }) => {
  const [loading, setLoading] = React.useState(true);
  const [allIngredients, setAllIngredients] = React.useState<IngredientItem[]>([]);
  const [filteredIngredients, setFilteredIngredients] = React.useState<IngredientItem[]>([]);
  const [selectedIngredients, setSelectedIngredients] = React.useState<string[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [dishName, setDishName] = React.useState(''); // optional: 'Name Your Dish'

  // Fetch all ingredients once
  React.useEffect(() => {
    const fetchIngredients = async () => {
      try {
        const res = await fetch('https://www.themealdb.com/api/json/v1/1/list.php?i=list');
        const json = await res.json();
        // The array is under json.meals
        if (json.meals) {
          setAllIngredients(json.meals);
          setFilteredIngredients(json.meals);
        }
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    };
    fetchIngredients();
  }, []);

  // Filter in real time
  React.useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredIngredients(allIngredients);
    } else {
      const lowerSearch = searchTerm.toLowerCase();
      const filtered = allIngredients.filter((item) =>
        item.strIngredient.toLowerCase().includes(lowerSearch)
      );
      setFilteredIngredients(filtered);
    }
  }, [searchTerm, allIngredients]);

  // Toggle selection
  const toggleSelection = (ingredientName: string) => {
    setSelectedIngredients((prev) => {
      if (prev.includes(ingredientName)) {
        return prev.filter((ing) => ing !== ingredientName);
      } else {
        return [...prev, ingredientName];
      }
    });
  };

  // Confirm selection and close
  const handleSuggestDish = () => {
    onClose(selectedIngredients);
  };

  return (
    <Modal
      animationType="slide"
      transparent
      onRequestClose={onRequestClose}
    >
      <View style={modalStyles.modalContainer}>
        <SafeAreaView style={modalStyles.safeArea}>
          {/* Close Icon */}
          <TouchableOpacity style={modalStyles.closeButton} onPress={onRequestClose}>
            <Ionicons name="close" size={24} color="#000" />
          </TouchableOpacity>

          {/* Dish Name Input */}
          <Text style={modalStyles.label}>Name Your Dish</Text>
          <TextInput
            style={modalStyles.dishNameInput}
            placeholder="Eg Avocado tortilla omelette."
            value={dishName}
            onChangeText={setDishName}
          />

          {/* Search Bar for Ingredients */}
          <Text style={modalStyles.ingredientsLabel}>
            Ingredients {selectedIngredients.length > 0 && `(${selectedIngredients.length} Item)`}
          </Text>
          {loading ? (
            <ActivityIndicator size="large" style={{ marginVertical: 20 }} />
          ) : (
            <>
              <View style={modalStyles.searchContainer}>
                <Ionicons name="search-outline" size={20} color="#999" style={{ marginRight: 8 }} />
                <TextInput
                  style={modalStyles.searchInput}
                  placeholder="Search ingredients..."
                  placeholderTextColor="#000"
                  value={searchTerm}
                  onChangeText={setSearchTerm}
                />
              </View>

              {/* Ingredient List */}
              <FlatList
                data={filteredIngredients}
                keyExtractor={(_, index) => `ingredient-${index}`}
                style={modalStyles.flatList}
                renderItem={({ item }) => {
                  const isSelected = selectedIngredients.includes(item.strIngredient);
                  return (
                    <TouchableOpacity
                      style={[
                        modalStyles.ingredientItem,
                        isSelected && { backgroundColor: '#d0f0c0' } // Light green
                      ]}
                      onPress={() => toggleSelection(item.strIngredient)}
                    >
                      {/* Ingredient Image */}
                      <Image
                        source={{
                          uri: `https://www.themealdb.com/images/ingredients/${item.strIngredient}.png`
                        }}
                        style={modalStyles.ingredientImage}
                      />
                      <Text style={modalStyles.ingredientText}>{item.strIngredient}</Text>
                    </TouchableOpacity>
                  );
                }}
              />
            </>
          )}

          {/* Bottom: Selected Ingredient List + Floating Button */}
          <View style={modalStyles.bottomContainer}>
            {/* Horizontal list of selected ingredients */}
            <View style={modalStyles.selectedContainer}>
              {selectedIngredients.length > 0 ? (
                <Text numberOfLines={2} style={modalStyles.selectedText}>
                  {selectedIngredients.join(', ')}
                </Text>
              ) : (
                <Text style={modalStyles.selectedPlaceholder}>No ingredients selected</Text>
              )}
            </View>

            {/* Floating Button */}
            <TouchableOpacity style={modalStyles.floatingButton} onPress={handleSuggestDish}>
              <Ionicons name="checkmark" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

// ------------------------------------
// 5) CustomList for your main content
// ------------------------------------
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
      style={{ backgroundColor: '#ffffff' }}
      contentContainerStyle={{ backgroundColor: '#ffffff' }}
    />
  );
};

// ------------------------------------
// 6) Styles
// ------------------------------------
const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#ffffff'
  },
  loaderContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#ffffff'
  },
  headerContainer: {
    marginTop: 50,
    paddingHorizontal: 20,
    paddingVertical: 30,
    position: 'relative',
  },
  headerTextContainer: {
    marginLeft: 30, // Make room for the back button
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'black'
  },
  headerSubtitle: {
    fontSize: 17,
    color: 'black'
  },
  searchBox: {
    flex: 1,
    backgroundColor: '#F0EEEE',
    borderRadius: 30,
    height: 40,
    justifyContent: 'center',
    marginLeft: 20,
    marginRight: 10,
    paddingHorizontal: 12
  },
  searchTextInput: {
    fontSize: 18,
    fontWeight: '400',
    color: '#000'
  },
  searchButton: {
    overflow: 'hidden',
    backgroundColor: '#3AA164',
    justifyContent: 'center',
    alignItems: 'center',
    borderTopLeftRadius: 30,
    borderBottomLeftRadius: 30,
    height: 40,
    width: 60
  },
  ingredientSearchButton: {
    marginVertical: 10,
    marginHorizontal: 20,
    padding: 12,
    backgroundColor: '#ff9800',
    borderRadius: 10,
    alignItems: 'center'
  },
  ingredientSearchButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16
  },
  categoryListContainer: {
    paddingHorizontal: 18,
    paddingVertical: 20
  },
  categoryItem: {
    overflow: 'hidden',
    borderRadius: 12,
    margin: 4,
    justifyContent: 'flex-end'
  },
  categoryImage: {
    width: 90,
    height: 90
  },
  categoryLabelContainer: {
    position: 'absolute',
    alignItems: 'center',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)'
  },
  categoryLabel: {
    color: 'white'
  },
  sectionTitle: {
    paddingHorizontal: 20,
    fontSize: 24,
    color: 'black',
    fontWeight: '600',
    fontFamily: 'serif'
  },
  trandingListContainer: {
    paddingHorizontal: 18,
    paddingVertical: 20
  },
  trandingItem: {
    overflow: 'hidden',
    borderRadius: 24,
    margin: 4,
    justifyContent: 'flex-end'
  },
  trandingImage: {
    width: 170,
    height: 170
  },
  trandingLabelContainer: {
    position: 'absolute',
    alignItems: 'flex-start',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.45)'
  },
  trandingLabel: {
    color: 'white',
    paddingHorizontal: 20,
    paddingVertical: 5
  },
  secondTrandingContainer: {
    paddingHorizontal: 18,
    paddingVertical: 20
  },
  verticalTrandingItem: {
    elevation: 2,
    width: '100%',
    overflow: 'hidden',
    flexDirection: 'row',
    borderRadius: 24,
    margin: 4,
    backgroundColor: 'white'
  },
  verticalTrandingTextContainer: {
    flex: 1,
    padding: 16
  },
  verticalTrandingTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: 'black'
  },
  verticalTrandingImageContainer: {
    marginRight: 18,
    borderRadius: 24,
    overflow: 'hidden'
  },
  verticalTrandingImage: {
    width: 120,
    height: 120
  },
  backButton: {
    position: 'absolute',
    left: 15,
    top: 32,
    padding: 5,
    zIndex: 10,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ------------------------------------
// 7) Modal Styles
// ------------------------------------
const modalStyles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: '#ffffffcc', // semi-transparent white
    justifyContent: 'flex-end'
  },
  safeArea: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%'
  },
  closeButton: {
    alignSelf: 'flex-end',
    padding: 10,
    marginRight: 10
  },
  label: {
    fontSize: 18,
    fontWeight: '600',
    marginHorizontal: 20,
    marginBottom: 5
  },
  dishNameInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 16
  },
  ingredientsLabel: {
    fontSize: 18,
    fontWeight: '600',
    marginHorizontal: 20,
    marginTop: 10
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginVertical: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    paddingHorizontal: 10
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 5,
    color: '#000'
  },
  flatList: {
    marginHorizontal: 20,
    marginBottom: 10
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10
  },
  ingredientImage: {
    width: 40,
    height: 40,
    marginRight: 10
  },
  ingredientText: {
    fontSize: 16,
    color: '#333'
  },
  bottomContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 20
  },
  selectedContainer: {
    flex: 1,
    paddingRight: 10
  },
  selectedText: {
    fontSize: 14,
    color: '#555'
  },
  selectedPlaceholder: {
    fontSize: 14,
    color: '#999'
  },
  floatingButton: {
    width: 50,
    height: 50,
    backgroundColor: '#3AA164',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center'
  }
});

// ------------------------------------
// 8) Export
// ------------------------------------
export default function HomeScreenWithRouter() {
  const router = useRouter();
  return <HomeScreen router={router} />;
}
