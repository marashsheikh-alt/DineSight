import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import NotificationBadge from './NotificationBadge';

interface AdminNavBarProps {
  clearNotificationsOnCustomRequestsOpen?: boolean;
}

const AdminNavBar: React.FC<AdminNavBarProps> = ({ clearNotificationsOnCustomRequestsOpen }) => {
  const router = useRouter();
  const pathname = usePathname();

  // Determine which icon should be highlighted based on current route
  const isActive = (route: string) => {
    return pathname.includes(route);
  };

  return (
    <View style={styles.bottomNav}>
      {/* Menu Management */}
      <TouchableOpacity 
        style={styles.navItem}
        onPress={() => router.push("/Admin/MenuManagement")}
      >
        <FontAwesome5 
          name="utensils" 
          size={24} 
          color={isActive("MenuManagement") ? "#32B768" : "#777"} 
        />
      </TouchableOpacity>
      
      {/* Notifications / Custom Requests */}
      <TouchableOpacity 
        style={styles.navItem}
        onPress={() => router.push("/Admin/CustomRequests")}
      >
        <View style={{ position: 'relative' }}>
          <Ionicons 
            name="notifications-outline" 
            size={26} 
            color={isActive("CustomRequests") ? "#32B768" : "#777"} 
          />
          <NotificationBadge clearOnScreenOpen={!!clearNotificationsOnCustomRequestsOpen && isActive("CustomRequests")} />
        </View>
      </TouchableOpacity>
      
      {/* Profile */}
      <TouchableOpacity 
        style={styles.navItem}
        onPress={() => router.push("/Admin/restaurantprofile")}
      >
        <Ionicons 
          name="person" 
          size={26} 
          color={isActive("restaurantprofile") ? "#32B768" : "#777"} 
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#EEEEEE",
    backgroundColor: "#FFFFFF",
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    height: 50,
  }
});

export default AdminNavBar; 