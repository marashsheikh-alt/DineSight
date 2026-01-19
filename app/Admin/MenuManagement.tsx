import React, { useState, useEffect, useCallback } from "react";
import { View, Text, FlatList, Image, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { FontAwesome5, Ionicons } from "@expo/vector-icons";
import { fetchMenuData } from "../services/menuService";
import {useRouter} from 'expo-router';
import { useUser } from "../context/UserContext";
import MenuModal from '../components/menuModal';
import AdminNavBar from '../components/AdminNavBar';
import { menuCache } from '../utils/cacheManager';
import logger from '../utils/logger';

// Define the types for the menu item
interface MenuItem {
  id: string;
  name: string;
  price: number;
  description: string;
  imageUrl: string;
}

// Define the types for the category
interface Category {
  id: string;
  name: string;
  items: MenuItem[];
}

const MenuManagement = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const router = useRouter();
  const { name } = useUser();
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState<boolean>(true);

  // Memoized fetch function
  const getMenuData = useCallback(async () => {
    if (!name) return;
    
    const menuData = await menuCache.getOrSet(name, async () => {
      logger.log(`🔄 FETCH: Loading menu data from server for ${name}`);
      return await fetchMenuData(name);
    });
    
    setCategories(menuData || []);
    setLoading(false);
  }, [name]);

  useEffect(() => {
    let isMounted = true;
    
    const loadData = async () => {
      if (isMounted) {
        setLoading(true);
        await getMenuData();
      }
    };
    
    loadData();
    
    return () => {
      isMounted = false;
    };
  }, [getMenuData]);

  // Function to handle adding a new item
  const handleAddItem = useCallback(() => {
    setModalVisible(true);
  }, []);

  // Function to handle closing the modal and refresh data
  const handleCloseModal = useCallback(() => {
    setModalVisible(false);
    // Force refresh menu data - also clear the cache to get fresh data
    menuCache.clear(name || '');
    // Immediately refresh to show new data
    setLoading(true);
    getMenuData().then(() => {
      setLoading(false);
    });
  }, [getMenuData, name]);
  
  // Function to handle immediate refresh after category creation
  const handleCategoryCreated = useCallback(() => {
    // Clear cache and refresh immediately
    menuCache.clear(name || '');
    setLoading(true);
    getMenuData().then(() => {
      setLoading(false);
    });
  }, [getMenuData, name]);
  
  // Function to handle immediate refresh after item is added
  const handleItemAdded = useCallback(() => {
    // Clear cache and refresh immediately
    menuCache.clear(name || '');
    setLoading(true);
    getMenuData().then(() => {
      setLoading(false);
    });
  }, [getMenuData, name]);

  return (
    <View style={styles.container}>
      {/* Header with Logo & App Name */}
      <View style={styles.header}>
        <FontAwesome5 name="utensils" size={24} color="#32B768" />
        <Text style={styles.headerText}>{name}</Text>
      </View>

      {/* Title Bar */}
      <View style={styles.titleBar}>
        <Text style={styles.titleText}>Menu Management</Text>
      </View>

      {/* Category & Items List */}
      {loading ? (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#32B768" style={{ marginTop: 20 }} />
      </View>
      ) : categories.length === 0 ? (
      <View style={styles.emptyContainer}>
        <FontAwesome5 name="utensils" size={50} color="#CCCCCC" />
        <Text style={styles.emptyText}>No menu items yet</Text>
        <Text style={styles.emptySubtext}>Add your first menu item to get started</Text>
        <TouchableOpacity style={styles.addFirstButton} onPress={handleAddItem}>
          <Text style={styles.addButtonText}>Add First Item</Text>
        </TouchableOpacity>
      </View>
      ) : (
      <ScrollView style={styles.scrollContainer}>
        {categories.map((category) => (
          <View key={category.id} style={styles.categoryContainer}>
            <Text style={styles.categoryTitle}>{category.name}</Text>
            <FlatList
              data={category.items}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              renderItem={({ item }) => (
                <View style={styles.itemContainer}>
                  <Image 
                    source={{ uri: item.imageUrl }} 
                    style={styles.image}
                    defaultSource={require('../../assets/placeholder.png')}
                  />
                  <Text style={styles.itemName}>
                  {item.name} ${typeof item.price === 'number' ? item.price.toFixed(2) : parseFloat(item.price as any).toFixed(2)}
                  </Text>
                  <Text style={styles.description} numberOfLines={3} ellipsizeMode="tail">
                    {item.description}
                  </Text>
                  <View style={styles.buttonContainer}>
                    <TouchableOpacity style={styles.editButton}>
                      <Text style={styles.buttonText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.deleteButton}>
                      <Text style={styles.buttonText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            />
          </View>
        ))}
      </ScrollView>
      )}

      {/* Add New Item Button */}
      {categories.length > 0 && (
        <TouchableOpacity style={styles.addButton} onPress={handleAddItem}>
        <Text style={styles.addButtonText}>Add New Item</Text>
      </TouchableOpacity>
      )}
      
       <MenuModal
        visible={modalVisible}
        onClose={handleCloseModal}
        userName={name || ''}
        categories={categories}
        onCategoryCreated={handleCategoryCreated}
        onItemAdded={handleItemAdded}
         />
      
      {/* Bottom Navigation */}
      <AdminNavBar />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#fff" 
  },
  scrollContainer: {
    flex: 1,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#666",
    marginTop: 8,
    textAlign: "center",
    marginBottom: 24,
  },
  addFirstButton: {
    backgroundColor: "#32B768",
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 50,
    paddingVertical: 15,
    backgroundColor: "#fff",
  },
  headerText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#32B768",
    marginLeft: 8,
  },
  titleBar: {
    backgroundColor: "#e9f5f0",
    paddingVertical: 10,
    alignItems: "center",
  },
  titleText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  categoryTitle: { 
    fontSize: 18, 
    fontWeight: "bold", 
    marginBottom: 10 
  },
  categoryContainer: { 
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  itemContainer: {
    backgroundColor: "#f8f8f8",
    borderRadius: 10,
    padding: 10,
    marginRight: 15,
    marginBottom: 8,
    alignItems: "center",
    width: 170,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
  },
  image: { 
    width: 110, 
    height: 100, 
    borderRadius: 10 
  },
  itemName: { 
    fontSize: 14, 
    fontWeight: "bold", 
    marginVertical: 5, 
    textAlign: "center" 
  },
  description: { 
    fontSize: 12, 
    textAlign: "center", 
    color: "#555",
    height: 50,
  },
  buttonContainer: { 
    flexDirection: "row", 
    marginTop: 10 
  },
  editButton: { 
    backgroundColor: "#32B768", 
    padding: 6, 
    borderRadius: 5, 
    marginRight: 5 
  },
  deleteButton: { 
    backgroundColor: "#E53935", 
    padding: 6, 
    borderRadius: 5 
  },
  buttonText: { 
    color: "#fff", 
    fontSize: 12 
  },
  addButton: {
    backgroundColor: "#32B768",
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 80,
    marginBottom: 16,
    marginTop: 8,
    alignItems: "center",
  },
  addButtonText: { 
    color: "#fff", 
    fontSize: 14, 
    fontWeight: "bold" 
  },
});

export default MenuManagement;
