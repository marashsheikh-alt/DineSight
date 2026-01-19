import React, { useState } from 'react';
import { useUser } from "../context/UserContext";
import saveUserInfo from "../services/userinfo"; 
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Platform,
  Keyboard,
  Alert,
  Dimensions,
  Image,
} from 'react-native';
import { FontAwesome5,MaterialIcons, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
const screenHeight = Dimensions.get('window').height;
const screenWidth = Dimensions.get('window').width;

export default function UserInformationScreen() {
  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [location, setLocation] = useState('');
   const router = useRouter();
  const [aboutUs, setAboutUs] = useState('');
  const { name, email } = useUser();
  

  const handleSubmit = async () => {
    if (!fullName.trim() || !contactNumber.trim() || !location.trim()) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }
  
    try {
      const result = await saveUserInfo(name ?? "", fullName, email ?? "", contactNumber, location, aboutUs);
  
      if (result?.success) {
        router.push("/Admin/restaurantprofile")
        Alert.alert("Success", "Restaurant information saved successfully!");
      } else {
        Alert.alert("Error", "Failed to save restaurant info. Please try again.");
      }
    } catch (error) {
      console.error("Error in handleSubmit:", error);
      Alert.alert("Error", "An unexpected error occurred.");
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
    <KeyboardAvoidingView
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      {/* Outer Container with Shadow */}
      <View style={styles.formContainer}>

      <View style={styles.logoContainer}>
            <Image
              source={require("../../assets/profile_logo.jpg")} // Change this to your icon image
              style={styles.logo}
            />
          </View>

        <Text style={styles.title}>Welcome To <Text style={{ color: '#32B768' }}>DineSight!</Text></Text>

        {/* Full Name Input */}
        <View style={styles.inputContainer}>
          <Ionicons name="person" size={24} color="#000" style={styles.iconStyle} />
          <TextInput
            style={styles.textInput}
            placeholder="Full Name *"
            placeholderTextColor="#000"
            value={fullName}
            onChangeText={setFullName}
          />
        </View>

        {/* Contact Number Input */}
        <View style={styles.inputContainer}>
          <Ionicons name="call" size={24} color="#000" style={styles.iconStyle} />
          <TextInput
            style={styles.textInput}
            placeholder="Contact Number *"
            placeholderTextColor="#000"
            keyboardType="phone-pad"
            value={contactNumber}
            onChangeText={setContactNumber}
          />
        </View>

        {/* Location Input */}
        <View style={styles.inputContainer}>
          <MaterialIcons name="location-pin" size={24} color="#000" style={styles.iconStyle} />
          <TextInput
            style={styles.textInput}
            placeholder="Location *"
            placeholderTextColor="#000"
            value={location}
            onChangeText={setLocation}
          />
        </View>

        {/* About Us Field (Multiline) */}
        <Text style={styles.aboutUsLabel}>About Us</Text>
        <View style={styles.textAreaContainer}>
          <TextInput
            style={styles.textArea}
            placeholder="Type..."
            placeholderTextColor="#000"
            value={aboutUs}
            onChangeText={setAboutUs}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>Submit</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

// ---- STYLES ----
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    padding: 20
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    width: screenWidth,
    alignSelf: 'center',
    elevation: 3, // Android shadow
    shadowColor: '#000', // iOS shadow
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    height: screenHeight, // Responsive height (60% of screen height)
    borderTopLeftRadius: 0,  // Top corners are pointy
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 40,  // Bottom corners are rounded
    borderBottomRightRadius: 40,
    justifyContent:'flex-end' // Pushes items up/down dynamically
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    color: '#333',
    paddingTop:10,
    marginTop:40,
    marginBottom:20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    height: 50,
    paddingHorizontal: 10,
    paddingVertical: 10,
    elevation: 3, // Android shadow
    shadowColor: '#000', // iOS shadow
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    margin:5,
  },
  logoContainer: {
    alignItems: 'center',
    width: 350,
    height: 320,
  },
  logo: {
    width: 400, // Adjust as needed
    height: 340, // Adjust as needed
  },
  iconStyle: {
    marginRight: 8
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#000'
  },
  aboutUsLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 10,
    marginBottom: 5,
    color: '#333', marginLeft:10,
  },
  textAreaContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    margin:5,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    fontSize: 16,
    color: '#333'
  },
  submitButton: {
    backgroundColor: '#32B768',
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 15,
    width: '90%',
    alignSelf: 'center',
    marginTop: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    marginBottom:20,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600'
  },
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#ddd",
    backgroundColor: "#fff",
  },
});