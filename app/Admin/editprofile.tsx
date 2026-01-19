import React, { useEffect,useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Keyboard,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Alert,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Dimensions,
  Image,
  Platform,
  StatusBar,
  ActivityIndicator
} from 'react-native';
import { styles as myStyles } from './restaurantprofile';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useRouter,useLocalSearchParams } from "expo-router";
import { updateRestaurantProfile} from '../services/updateInfo'; 
import { SafeAreaView } from 'react-native-safe-area-context';


const { width } = Dimensions.get('window');

export default function EditProfileScreen() {
  const router=useRouter();
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [location, setlocation] = useState('');
  const [contactNumber, setContact] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
 const params=useLocalSearchParams();
 const { profile_pic, cover_pic,userName } = params;
 const restaurantUserName = Array.isArray(userName) ? userName[0] : userName;
  const handleChangeProfilePicture = () => {
    // Integrate your image picker or camera logic here
  };
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  const openImage = (image: any) => {
    setSelectedImage(image);
    setModalVisible(true);
  };

  const handleUpdate = async () => {
    setUpdating(true);
    setUploadingImages(true);
    try {
      const updatedData = {
        profileImageUri: profileImage,
        coverImageUri: coverImage,
        name,
        bio,
        location,
        contactNumber, 
      };

      const result = await updateRestaurantProfile(restaurantUserName, updatedData);
      
      if (result.success) {
        setUploadingImages(false);
        setUpdating(false);
        Alert.alert('Success', 'Profile updated successfully!', [
          {
            text: 'OK',
            onPress: () => {
              // Navigate back to profile screen which will refresh
              router.back();
            }
          }
        ]);
      } else {
        setUploadingImages(false);
        setUpdating(false);
        Alert.alert('Error', 'Could not update profile. Please try again.');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      setUploadingImages(false);
      setUpdating(false);
      Alert.alert('Error', 'Could not update profile');
    }
  };
  useEffect(() => {
    if (profile_pic) {
      setProfileImage(Array.isArray(profile_pic) ? profile_pic[0] : profile_pic);
    }
    if (cover_pic) {
      setCoverImage(Array.isArray(cover_pic) ? cover_pic[0] : cover_pic);
    }
  }, [profile_pic, cover_pic]);

  const pickImage = async (type: 'profile' | 'cover') => {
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

      if (!result.canceled && result.assets.length > 0) {
        const selectedUri = result.assets[0].uri;

        if (type === 'profile') {
          setProfileImage(selectedUri);
        } else {
          setCoverImage(selectedUri);
        }
      }
    } catch (error) {
      console.error('Image picker error:', error);
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#fff" />
        {/* Header with Back Button */}
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={24} color="#000" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Profile</Text>
            <View style={styles.headerSpacer} />
          </View>
        </SafeAreaView>
        {/* Content Area */}
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.contentWrapper}
        >
          <ScrollView contentContainerStyle={styles.scrollContainer}>
            {/* Cover Image */}
            <View style={myStyles.coverContainer}>
              {coverImage ? (
                <Image source={{ uri: coverImage }} style={myStyles.coverImage} />
              ) : (
                <View style={styles.coverPlaceholder}>
                  <Ionicons name="image-outline" size={50} color="gray" />
                </View>
              )}
            </View>
            
            {/* Profile Picture */}
            <View style={myStyles.avatarContainer}>
              {profileImage ? (
                <Image source={{ uri: profileImage }} style={myStyles.avatarImage} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person-outline" size={50} color="gray" />
                </View>
              )}
            </View>

            {/* Dropdown Toggle Button for Profile Picture Options */}
            <TouchableOpacity
              onPress={() => setShowDropdown(!showDropdown)}
              style={styles.changeProfileButton}
            >
              <Ionicons
                name={showDropdown ? "chevron-down" : "chevron-up"}
                size={25}
                color="#4EA8DE"
                style={{ marginLeft: 5 }}
              />
            </TouchableOpacity>

            {/* Dropdown Menu for Profile Picture Options */}
            {showDropdown && (
              <View style={styles.dropdownContainer}>
                {/* Round Arrow positioned a bit down */}
                <View style={styles.dropdownContent}>
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => { 
                      pickImage('profile'); 
                      setShowDropdown(false);
                    }}
                  >
                    <Text style={styles.dropdownItemText}>Change Profile Picture</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => { 
                      pickImage('cover'); 
                      setShowDropdown(false); 
                    }}
                  >
                    <Text style={styles.dropdownItemText}>Change Cover Photo</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Name Input */}
            <Text style={styles.inputLabel}>Full Name</Text>
            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    placeholderTextColor="#000"
                    placeholder="Change your name"
                    value={name}
                    onChangeText={setName}
                />
            </View>

            {/* Username Input */}
            <Text style={styles.inputLabel}>Contact Number</Text>
            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    placeholder="Type your number"
                    placeholderTextColor="#000"
                    value={contactNumber}
                    onChangeText={setContact}
                />
            </View>
            <Text style={styles.inputLabel}>Location</Text>
            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    placeholder="Type your location"
                    placeholderTextColor="#000"
                    value={location}
                    onChangeText={setlocation}
                />
            </View>
            {/* Bio Input */}
            <Text style={styles.inputLabel}>Bio</Text>
            <View style={styles.inputContainer}>
                <TextInput
                    style={[styles.input, styles.bioInput]}
                    placeholder="Type your bio"
                    placeholderTextColor="#000"
                    multiline
                    value={bio}
                    onChangeText={setBio}
                />
            </View>
    
            
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Static Update Button at Bottom */}
        <View style={styles.staticButtonContainer} pointerEvents="box-none">
          <TouchableOpacity 
            style={[styles.updateButton, updating && styles.disabledButton]} 
            onPress={handleUpdate}
            disabled={updating}
          >
            {updating ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={[styles.updateButtonText, { marginLeft: 10 }]}>
                  {uploadingImages ? 'Uploading images...' : 'Updating profile...'}
                </Text>
              </View>
            ) : (
              <Text style={styles.updateButtonText}>Update</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
      </TouchableWithoutFeedback>
    );
    
};

// ---------------- STYLES ----------------
const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 56,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 8,
    zIndex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40, // Same width as back button to center the title
  },
  container: {
    flex: 1,
    backgroundColor: '#F6F6F6',
  },
  contentWrapper: {
    flex: 1,
  },
  scrollContainer: {
    alignItems: 'center',
    paddingBottom: 100, // Extra space so content doesn't overlap update button
  },
  changeProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 13,
  },
  dropdownContainer: {
    width: '50%',
    alignSelf: 'center',
    position: 'absolute',
    marginTop: '45%',
    top: 110, // Position the dropdown without pushing content down
    zIndex: 10,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: '#ccc',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E0E0E0',
  },
  coverPlaceholder: {
    width: '100%',
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E0E0E0',
  },
  dropdownContent: {
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
    paddingVertical: 10,
    marginTop: '20%',
    paddingHorizontal: 15,
    elevation: 5,
  },
  dropdownItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  dropdownItemText: {
    color: '#FFF',
    fontSize: 16,
  },
  inputLabel: {
    color: 'black',
    fontSize: 16,
    fontWeight: 'bold',
    alignSelf: 'flex-start',
    marginLeft: width * 0.06, // Align with input boxes
    marginBottom: '-3%', // Reduce space between label and input field
    marginTop: 5,
  },
  inputContainer: {
    width: width * 0.9,
    backgroundColor: '#B4D7BE',
    borderRadius: 8,
    marginBottom: 10,
    paddingHorizontal: 15,
    paddingVertical: 5,
    marginTop: 20,
  },
  input: {
    color: '#000',
    fontSize: 16,
  },
  bioInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  rowContainer: {
    width: width * 0.9,
    flexDirection: 'row',
    backgroundColor: '#B4D7BE',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  rowTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowTitle: {
    color: 'gray',
    fontSize: 16,
    fontWeight: '500',
  },
  rowValue: {
    color: 'black',
    fontSize: 14,
    marginLeft: 10,
  },
  genderDropdown: {
    width: width * 0.9,
    backgroundColor: '#1E1E1E',
    borderRadius: 8,
    marginBottom: 15,
    paddingHorizontal: 15,
  },
  staticButtonContainer: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  updateButton: {
    backgroundColor: '#32B768',
    width: width * 0.8,
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  updateButtonText: {
    color: '#FFF',
    fontSize: 18,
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