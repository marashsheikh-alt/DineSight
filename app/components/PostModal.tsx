import React, { useState } from 'react';
import { View, Text, Keyboard,TextInput, TouchableOpacity, StyleSheet, Modal,Alert, Platform, TouchableWithoutFeedback, KeyboardAvoidingView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { addPost } from '../services/postService';
import * as FileSystem from 'expo-file-system';

interface PostModalProps {
  visible: boolean;
  onClose: () => void;
  userName: string;
  onPostCreated?: () => void; // Callback to refresh posts
}

export default function PostModal({ visible, onClose, userName, onPostCreated }: PostModalProps) {
  const [content, setContent] = useState('');
  const [fullName, setFullName] = useState('');
  const [images, setImages] = useState<any[]>([]);
  const [restaurantTag, setRestaurantTag] = useState('');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [posting, setPosting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

 const pickImage = async () => {
  try {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'We need access to your photos to upload images');
        return;
      }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images', 
      allowsMultipleSelection: true,
      quality: 0.5,
      selectionLimit: 5,
      base64: false,
    });

    console.log(result)

    if (!result.canceled && result.assets) {
        setImages(result.assets.map(asset => ({
          uri: asset.uri,
          type: asset.mimeType || 'image/jpeg',
        })));
      }
  } catch (error) {
    console.error('Image picker error:', error);
  }
};

const onReset = async () => {
    setContent('');
    setImages([]);
    setRestaurantTag('');
    setLocation('');
    setPrice('');
    onClose();
};

const submitPost = async () => {
    setPosting(true);
    setUploadingImages(true);
    try {
        // Create base post without images
        const basePost = {
          fullName,
          userName,
          content,
          restaurantTag,
          location,
          price,
          timestamp: new Date(),
        };
    
        // Pass images separately
        await addPost(basePost, images);
        
        // Reset form
        setContent('');
        setImages([]);
        setRestaurantTag('');
        setLocation('');
        setPrice('');
        setPosting(false);
        setUploadingImages(false);
        
        // Notify parent to refresh posts
        if (onPostCreated) {
          onPostCreated();
        }
        
        Alert.alert('Success', 'Post created successfully!');
        onClose();
      } catch (error) {
        console.error('Error creating post:', error);
        setPosting(false);
        setUploadingImages(false);
        Alert.alert('Error', 'Could not create post. Please try again.');
      }
  };

const handleSubmit = async () => {
    if (!restaurantTag) {
      Alert.alert('Missing Restaurant Tag', 'Please tag a restaurant before posting');
      return;
    }

    if (images.length === 0) {
      Alert.alert('No Images', 'Would you like to post without images?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Post Anyway', onPress: () => submitPost() },
      ]);
    } else {
      await submitPost();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
     <KeyboardAvoidingView style={styles.modalContainer} behavior="padding">
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Create New Post</Text>
            <TouchableOpacity onPress={onReset}>
              <Ionicons name="close" size={24} color="#000" />
            </TouchableOpacity>
          </View>

          <TextInput
            placeholder="Tag Restaurant (required)"
            placeholderTextColor="#000"
            value={restaurantTag}
            onChangeText={setRestaurantTag}
            style={styles.input}
          />

          <TextInput
            placeholder="Location"
            placeholderTextColor="#000"
            value={location}
            onChangeText={setLocation}
            style={styles.input}
          />

          <TextInput
            placeholder="Price (optional)"
            placeholderTextColor="#000"
            value={price}
            onChangeText={setPrice}
            style={styles.input}
            keyboardType="numeric"
          />

          <TextInput
            placeholder="Share your experience..."
            placeholderTextColor="#000"
            value={content}
            onChangeText={setContent}
            multiline
            style={[styles.input, styles.contentInput]}
          />

          <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
            <Ionicons name="image-outline" size={20} color="#fff" />
            <Text style={styles.buttonText}>Add ({images.length})</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.submitButton, posting && styles.disabledButton]} 
            onPress={handleSubmit}
            disabled={posting}
          >
            {posting ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={[styles.buttonText, { marginLeft: 10 }]}>
                  {uploadingImages ? 'Uploading images...' : 'Creating post...'}
                </Text>
              </View>
            ) : (
              <Text style={styles.buttonText}>Post</Text>
            )}
          </TouchableOpacity>
        </View>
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
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
    color: '#000',
  },
  contentInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  imageButton: {
    flexDirection: 'row',
    backgroundColor: '#88D2A6',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  submitButton: {
    backgroundColor: '#32B768',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    marginLeft: 10,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.6,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});