import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";


interface BottomNavigationBarProps {
  showCenterButton?: boolean;
  onCenterPress?: () => void;
}

const BottomNavigationBar: React.FC<BottomNavigationBarProps> = ({
  showCenterButton = false,
  onCenterPress,
}) => {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.push("/")}>
        <Ionicons name="home-outline" size={24} color="green" />
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push("/Chatbot/chatbot")}>
        <MaterialIcons name="smart-toy" size={24} color="gray" />
      </TouchableOpacity>

      {showCenterButton && (
        <View style={styles.centerButtonContainer}>
          <TouchableOpacity style={styles.centerButton} onPress={onCenterPress}>
            <Ionicons name="add" size={36} color="white" />
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity onPress={() => router.push("/Customize/OrderHistory")}>
        <Ionicons name="list" size={24} color="gray" />
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push("/Posts/Posting")}>
        <MaterialIcons name="event-note" size={24} color="gray" />
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push("/Profile/profile")}>
        <Ionicons name="person-outline" size={24} color="gray" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 80,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: "#ccc",
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  centerButtonContainer: {
    position: "absolute",
    bottom: 30,
    alignSelf: "center",
    backgroundColor: "white",
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  centerButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "green",
    justifyContent: "center",
    alignItems: "center",
  },
});

export default BottomNavigationBar;