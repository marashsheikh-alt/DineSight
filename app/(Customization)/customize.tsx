import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";


const App = () => {
    const router=useRouter();
  // Ingredient data
  const [ingredients, setIngredients] = useState([
    { id: '1', name: 'Tortilla Chips', count: 2, icon: require('../../assets/tortilla-chips.png') },
    { id: '2', name: 'Avocado', count: 1, icon: require('../../assets/avocado.png') },
    { id: '3', name: 'Red Cabbage', count: 1, icon: require('../../assets/red-cabbage.png') },
    { id: '4', name: 'Peanuts', count: 1, icon: require('../../assets/peanuts.png') },
    { id: '5', name: 'Red Onions', count: 1, icon: require('../../assets/onion.png') },
  ]);

  // Increment Ingredient Count
  const incrementCount = (id: string) => {
    const updatedIngredients = ingredients.map((ingredient) =>
      ingredient.id === id ? { ...ingredient, count: ingredient.count + 1 } : ingredient
    );
    setIngredients(updatedIngredients);
  };

  // Decrement Ingredient Count
  const decrementCount = (id: string) => {
    const updatedIngredients = ingredients.map((ingredient) =>
      ingredient.id === id && ingredient.count > 0
        ? { ...ingredient, count: ingredient.count - 1 }
        : ingredient
    );
    setIngredients(updatedIngredients);
  };

  // Render each ingredient
  const renderIngredient = ({ item }: { item: any }) => (
    <View style={styles.ingredientContainer}>
      <Image source={item.icon} style={styles.ingredientIcon} />
      <Text style={styles.ingredientName}>{item.name}</Text>
      <View style={styles.counterContainer}>
        <TouchableOpacity
          style={styles.counterButton}
          onPress={() => decrementCount(item.id)}
        >
          <Text style={styles.counterButtonText}>-</Text>
        </TouchableOpacity>
        <Text style={styles.counterText}>{item.count}</Text>
        <TouchableOpacity
          style={styles.counterButton}
          onPress={() => incrementCount(item.id)}
        >
          <Text style={styles.counterButtonText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Image Banner */}
      <Image
        source={require('../../assets/Kebabjees.png')}
        style={styles.bannerImage}
      />

      {/* Dish Name Input */}
      <Text style={styles.label}>Name Your Dish</Text>
      <TextInput
        style={styles.textInput}
        placeholder="Eg: Avocado tortilla croquettes"
        placeholderTextColor="#000"
      />

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity style={styles.tabActive}>
          <Text style={styles.tabTextActive}>Ingredients</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabInactive}>
          <Text style={styles.tabTextInactive}>Instructions</Text>
        </TouchableOpacity>
      </View>

      {/* Ingredients List */}
      <View style={styles.ingredientsHeader}>
        <Text style={styles.sectionTitle}>Ingredients</Text>
        <Text style={styles.sectionCount}>{ingredients.length} Item(s)</Text>
      </View>
      <FlatList
        data={ingredients}
        renderItem={renderIngredient}
        keyExtractor={(item) => item.id}
        style={styles.ingredientList}
      />

      {/* Suggest Dish Button */}
      <TouchableOpacity style={styles.suggestButton}>
        <Text style={styles.suggestButtonText}>Suggest Dish</Text>
      </TouchableOpacity>

      {/* Bottom Navigation Bar */}
      <View style={styles.navigationBar}>
        <TouchableOpacity onPress={() => router.push("/")}>
          <Ionicons name="home" size={24} color="green" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/search")}>
          <MaterialIcons name="event-note" size={24} color="gray" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Posts/Posting")}>
          <MaterialIcons name="bookmark-outline" size={24} color="gray" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Profile/profile")}>
          <Ionicons name="person-outline" size={24} color="gray" />
        </TouchableOpacity>
        </View>
    </View>
  );
};

export default App;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  bannerImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 20,
    marginTop: 10,
    color: '#333',
  },
  textInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginHorizontal: 20,
    marginTop: 10,
    padding: 12,
    color: '#000',
    fontSize: 16,
    color: '#333',
  },
  tabsContainer: {
    flexDirection: 'row',
    marginTop: 20,
    marginHorizontal: 20,
  },
  tabActive: {
    flex: 1,
    backgroundColor: '#2ecc71',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabInactive: {
    flex: 1,
    backgroundColor: '#ddd',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginLeft: 10,
  },
  tabTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  tabTextInactive: {
    color: '#888',
    fontWeight: 'bold',
  },
  ingredientsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  sectionCount: {
    fontSize: 14,
    color: '#888',
  },
  ingredientList: {
    flexGrow: 0,
    marginHorizontal: 20,
  },
  ingredientContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  ingredientIcon: {
    width: 40,
    height: 40,
    marginRight: 10,
  },
  ingredientName: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  counterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  counterButton: {
    backgroundColor: '#ddd',
    padding: 5,
    borderRadius: 4,
  },
  counterButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  counterText: {
    fontSize: 16,
    marginHorizontal: 10,
    color: '#333',
  },
  suggestButton: {
    backgroundColor: '#2ecc71',
    paddingVertical: 15,
    marginHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
    marginBottom:30,
  },
  suggestButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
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
