import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { addMenuItem, createCategory, ensureMenuDocument } from '../services/menuService';

interface Category {
  id: string;
  name: string;
}

interface MenuModalProps {
  categories: Category[];
  userName: string;
  visible: boolean;
  onClose: () => void;
  onCategoryCreated?: () => void; // Callback to refresh categories
  onItemAdded?: () => void; // Callback to refresh menu after item is added
}

export default function MenuModal({ visible, onClose, userName, categories, onCategoryCreated, onItemAdded }: MenuModalProps) {
  const [itemName, setItemName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [addingItem, setAddingItem] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'We need access to your photos to upload images');
        return;
      }
  
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images', 
        allowsMultipleSelection: false,
        quality: 0.5,
        selectionLimit: 1,
        base64: false,
      });
  
      console.log("image picker result",result)
  
      if (!result.canceled && result.assets.length > 0) {
        setImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Image picker error:', error);
    }
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) {
      Alert.alert('Error', 'Please enter a category name');
      return;
    }

    setCreatingCategory(true);
    try {
      // Ensure menu document exists
      await ensureMenuDocument(userName);
      
      const categoryId = await createCategory(userName, newCategoryName.trim());
      if (categoryId) {
        Alert.alert('Success', 'Category created successfully! You can now add items to it.');
        setNewCategoryName('');
        setShowCreateCategory(false);
        // Select the newly created category
        setSelectedCategory(categoryId);
        // Notify parent to refresh categories
        if (onCategoryCreated) {
          onCategoryCreated();
        }
      } else {
        Alert.alert('Error', 'Could not create category');
      }
    } catch (error) {
      console.error('Error creating category:', error);
      Alert.alert('Error', 'Could not create category');
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedCategory) {
      Alert.alert('Missing Category', 'Please select or create a category before adding the item');
      return;
    }
    if (!image) {
      Alert.alert('Missing Image', 'Please upload an image before adding the item');
      return;
    }
    if (!itemName.trim()) {
      Alert.alert('Missing Name', 'Please provide a name for the item');
      return;
    }
    if (!price.trim()) {
      Alert.alert('Missing Price', 'Please provide a price for the item');
      return;
    }
    if (isNaN(parseFloat(price))) {
      Alert.alert('Invalid Price', 'Please enter a valid number for the price');
      return;
    }
    
    setAddingItem(true);
    try {
      // Ensure menu document exists before adding item
      await ensureMenuDocument(userName);
      await submitMenuItem();
    } catch (error) {
      console.error('Error in handleSubmit:', error);
      Alert.alert('Error', 'Could not add item. Please try again.');
    } finally {
      setAddingItem(false);
    }
  };

  const submitMenuItem = async () => {
    try {
      setUploadingImage(true);
      const menuItem = {
        id: '',  // Firestore will auto-generate this ID
        name: itemName,  // Correct field for name
        price: parseFloat(price),  // Convert price to a number
        description,
        imageUrl: '', // Placeholder for image URL
      };

      // Call the addMenuItem service to upload the item and image to the correct category
      const result = await addMenuItem(selectedCategory||'', menuItem, image); // Pass categoryId, menuItem, and image URI
      
      if (result) {
        // Reset form after successful submission
        setDescription('');
        setImage('');
        setItemName('');
        setSelectedCategory(null);
        setPrice('');
        setUploadingImage(false);
        
        // Notify parent to refresh menu immediately
        if (onItemAdded) {
          onItemAdded();
        }
        
        Alert.alert('Success', 'Item added successfully!');
        // Close modal - parent will handle refresh
        onClose();
      } else {
        setUploadingImage(false);
        Alert.alert('Error', 'Could not add the menu item. Please try again.');
      }

    } catch (error) {
      console.error('Error creating menu item:', error);
      setUploadingImage(false);
      Alert.alert('Error', 'Could not add the menu item');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <KeyboardAvoidingView style={styles.modalContainer} behavior="padding">
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Select or Create Category</Text>
                  <TouchableOpacity
                    style={styles.createCategoryButton}
                    onPress={() => setShowCreateCategory(!showCreateCategory)}
                  >
                    <Ionicons 
                      name={showCreateCategory ? "close" : "add"} 
                      size={20} 
                      color="#32B768" 
                    />
                    <Text style={styles.createCategoryText}>
                      {showCreateCategory ? 'Cancel' : 'New Category'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {showCreateCategory && (
                  <View style={styles.createCategoryContainer}>
                    <TextInput
                      placeholder="Category Name (e.g., Appetizers, Main Course)"
                      value={newCategoryName}
                      onChangeText={setNewCategoryName}
                      style={styles.input}
                      placeholderTextColor="#000"
                    />
                    <TouchableOpacity
                      style={[styles.createButton, creatingCategory && styles.disabledButton]}
                      onPress={handleCreateCategory}
                      disabled={creatingCategory}
                    >
                      {creatingCategory ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={styles.buttonText}>Create Category</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}

                {categories.length === 0 && !showCreateCategory ? (
                  <View style={styles.emptyCategoriesContainer}>
                    <Ionicons name="folder-outline" size={40} color="#CCCCCC" />
                    <Text style={styles.emptyCategoriesText}>No categories yet</Text>
                    <Text style={styles.emptyCategoriesSubtext}>
                      Create your first category to start adding menu items
                    </Text>
                  </View>
                ) : (
                  <View style={styles.categoryContainer}>
                    {categories.map((category) => (
                      <TouchableOpacity
                        key={category.id}
                        style={[
                          styles.categoryButton,
                          selectedCategory === category.id && styles.selectedCategory,
                        ]}
                        onPress={() => setSelectedCategory(category.id)}
                      >
                        <Text style={[
                          styles.categoryButtonText,
                          selectedCategory === category.id && styles.selectedCategoryText
                        ]}>
                          {category.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Item Details</Text>
                
                <TextInput
                  placeholder="Item Name"
                  value={itemName}
                  onChangeText={setItemName}
                  style={styles.input}
                  placeholderTextColor="#000"
                />

                <TextInput
                  placeholder="Price (e.g., 15.99)"
                  value={price}
                  onChangeText={setPrice}
                  style={styles.input}
                  keyboardType="decimal-pad"
                  placeholderTextColor="#000"
                />

                <TextInput
                  placeholder="Description"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={4}
                  style={[styles.input, styles.textArea]}
                  placeholderTextColor="#000"
                />

                <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
                  <Ionicons name="image-outline" size={20} color="#fff" />
                  <Text style={styles.buttonText}>
                    {image ? 'Change Image' : 'Upload Image'}
                  </Text>
                </TouchableOpacity>
                {image && (
                  <Text style={styles.imageSelectedText}>✓ Image selected</Text>
                )}

                <TouchableOpacity 
                  style={[styles.submitButton, (!selectedCategory || addingItem) && styles.disabledButton]} 
                  onPress={handleSubmit}
                  disabled={!selectedCategory || addingItem}
                >
                  {addingItem ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="small" color="#fff" />
                      <Text style={[styles.buttonText, { marginLeft: 10 }]}>
                        {uploadingImage ? 'Uploading image...' : 'Adding item...'}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.buttonText}>Add Item</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  scrollView: {
    maxHeight: 500,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  createCategoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#32B768',
  },
  createCategoryText: {
    color: '#32B768',
    marginLeft: 5,
    fontWeight: '600',
  },
  createCategoryContainer: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  createButton: {
    backgroundColor: '#32B768',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  emptyCategoriesContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  emptyCategoriesText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 10,
  },
  emptyCategoriesSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  categoryButton: {
    backgroundColor: '#f0f0f0',
    padding: 12,
    borderRadius: 8,
    margin: 5,
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  selectedCategory: {
    backgroundColor: '#32B768',
    borderColor: '#32B768',
  },
  categoryButtonText: {
    color: '#333',
    fontWeight: '500',
  },
  selectedCategoryText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#000',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  imageSelectedText: {
    color: '#32B768',
    fontSize: 12,
    marginTop: -10,
    marginBottom: 10,
    textAlign: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  imageButton: {
    backgroundColor: '#88D2A6',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  addButton: {
    backgroundColor: '#28a745',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  submitButton: {
    backgroundColor: '#32B768',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
