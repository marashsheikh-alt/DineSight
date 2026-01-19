import React, { useState, useEffect, useRef } from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useClerk } from "@clerk/clerk-expo";
import { useUser } from "../context/UserContext";

// Define interface for profile data
interface ProfileData {
  name: string;
  email: string;
}

// Create a static cache to persist user profile data
let cachedProfileData: ProfileData | null = null;

const ProfilePage = () => {
  const router = useRouter();
  const { signOut } = useClerk();
  const isInitialMount = useRef(true);
  const { name, email } = useUser();
  
  // Initialize state from cache if available, otherwise use defaults or context values
  const [profileData, setProfileData] = useState(cachedProfileData || {
    name: name || "Your Name",
    email: email || "your.email@example.com",
    // Add other profile data as needed
  });
  
  // Effect to fetch profile data if needed
  useEffect(() => {
    // If we have cached data and not first mount, skip fetching
    if (cachedProfileData && !isInitialMount.current) {
      console.log("Using cached profile data");
      return;
    }
    
    // This would be where you'd fetch profile data from an API if needed
    const loadProfileData = async () => {
      try {
        // For now, we'll just use the data from context
        const data = {
          name: name || "Your Name",
          email: email || "your.email@example.com",
          // Add other profile properties as needed
        };
        
        setProfileData(data);
        // Update cache
        cachedProfileData = data;
      } catch (error) {
        console.error("Error loading profile:", error);
      } finally {
        isInitialMount.current = false;
      }
    };
    
    loadProfileData();
  }, [name, email]);
  
  // Clear cache on logout
  const handleLogout = async () => {
    try {
      // Clear our profile cache
      cachedProfileData = null;
      
      // Perform logout - AuthGuard will automatically redirect to sign-in
      await signOut();
      console.log("User signed out successfully");
      // No need to manually navigate - AuthGuard will handle redirect
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.profileContainer}>
        <View style={styles.profileImageContainer}>
          <Ionicons name="person" size={40} color="#32B768" />
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{profileData.name}</Text>
          <Text style={styles.profileEmail}>{profileData.email}</Text>
        </View>
        <Ionicons name="notifications-outline" size={24} color="red" style={styles.notificationIcon} />
      </View>

      {/* Account Setting Section */}
      <TouchableOpacity style={styles.settingContainer}>
        <Ionicons name="settings-outline" size={24} color="#555" />
        <Text style={styles.settingText}>Account setting</Text>
        <Ionicons name="chevron-forward" size={20} color="#ccc" />
      </TouchableOpacity>

      {/* Menu Options */}
      <View style={styles.menuContainer}>
        <TouchableOpacity style={styles.menuItem}>
          <View style={styles.menuItemContent}>
            <Ionicons name="language-outline" size={24} color="#555" style={styles.menuIcon} />
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuTitle}>Language</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem}>
          <View style={styles.menuItemContent}>
            <MaterialIcons name="feedback" size={24} color="#555" style={styles.menuIcon} />
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuTitle}>Feedback</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem}>
          <View style={styles.menuItemContent}>
            <Ionicons name="star-outline" size={24} color="#555" style={styles.menuIcon} />
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuTitle}>Rate us</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem}>
          <View style={styles.menuItemContent}>
            <Ionicons name="newspaper-outline" size={24} color="#555" style={styles.menuIcon} />
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuTitle}>New Version</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push("/Customize/OrderHistory")}
        >
          <View style={styles.menuItemContent}>
            <Ionicons
              name="list-outline"
              size={24}
              color="#32B768"
              style={styles.menuIcon}
            />
            <View style={styles.menuTextContainer}>
              <Text style={styles.menuTitle}>Order History</Text>
              <Text style={styles.menuSubtitle}>View your previous orders</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
      </View>

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

{/* Bottom Navigation Bar */}
<View style={styles.navigationBar}>
  <TouchableOpacity onPress={() => router.push("/")}>
    <Ionicons name="home" size={24} color="gray" />
  </TouchableOpacity>
  <TouchableOpacity onPress={() => router.push("/Chatbot/chatbot")}>
    <MaterialIcons name="smart-toy" size={24} color="gray" />
  </TouchableOpacity>
  <TouchableOpacity onPress={() => router.push("/Posts/Posting")}>
    <MaterialIcons name="event-note" size={24} color="gray" />
  </TouchableOpacity>
  <TouchableOpacity onPress={() => router.push("/Customize/CustomHome")}>
    <Ionicons name="restaurant" size={24} color="gray" />
  </TouchableOpacity>
  <TouchableOpacity onPress={() => router.push("/Profile/profile")}>
    <Ionicons name="person-outline" size={30} color="green" />
  </TouchableOpacity>
</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9f9f9",
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 100,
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
  profileContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  profileImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#e8f5e9",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: "#777",
  },
  notificationIcon: {
    marginLeft: 8,
  },
  settingContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  settingText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
    color: "#333",
    fontWeight: "500",
  },
  menuContainer: {
    backgroundColor: "#fff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  menuItemContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  menuIcon: {
    marginRight: 12,
    width: 24,
    height: 24,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
  },
  menuSubtitle: {
    fontSize: 13,
    color: "#777",
    marginTop: 2,
  },
  divider: {
    height: 0,
  },
  logoutButton: {
    backgroundColor: "#e53935",
    paddingVertical: 14,
    width: "100%",
    alignSelf: "center",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  logoutText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default ProfilePage;
