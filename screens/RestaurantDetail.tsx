import React from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons,MaterialIcons } from '@expo/vector-icons';

const RestaurantDetailsScreen = () => {
  return (
    <View style={styles.container}>
      {/* Header */}
        <View style={styles.header}>
            <TouchableOpacity style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Restaurant Details</Text>
        </View>


      <ScrollView style={styles.content}>
        {/* Restaurant Info */}
        <View style={styles.infoContainer}>
          <View style={styles.infoHeader}>
            <Text style={styles.restaurantName}>Kababjees</Text>
            <TouchableOpacity>
              <Text style={styles.reserveText}>Reserve Table</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.restaurantAddress}>
            <Ionicons name="location-outline" size={16} color="green" /> Bedian Rd, Askari XI, Lahore
          </Text>

          <Image
            source={require('../assets/Kebabjees.png')} 
            style={styles.restaurantImage}
            resizeMode="cover"
          />

          <View style={styles.statusContainer}>
            <Text style={styles.status}>
              <Ionicons name="ellipse" size={12} color="32B768" /> Open today
            </Text>
            <Text style={styles.timings}>10:00 AM - 12:00 PM</Text>
            <TouchableOpacity>
              <Text style={styles.visitLink}>
                <Ionicons name="navigate-outline" size={16} color="#1e90ff" /> Visit the Restaurant
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Menu Section */}
        <View style={styles.menuContainer}>
          <View style={styles.menuHeader}>
            <Text style={styles.menuTitle}>Menu</Text>
            <TouchableOpacity>
              <Text style={styles.customizeText}>Customize &gt;</Text>
            </TouchableOpacity>
          </View>

          {/* Categories */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categories}>
            <TouchableOpacity style={[styles.categoryButton, styles.activeCategory]}>
              <Text style={styles.categoryTextActive}>Fast Food</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.categoryButton}>
              <Text style={styles.categoryText}>Italian</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.categoryButton}>
              <Text style={styles.categoryText}>Desi</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.categoryButton}>
              <Text style={styles.categoryText}>Pan Asian</Text>
            </TouchableOpacity>
          </ScrollView>

          {/* Menu Items */}
          <View style={styles.menuItem}>
            <Image source={require('../assets/image14.png')} style={styles.menuItemImage} />
            <View style={styles.menuItemDetails}>
              <Text style={styles.menuItemName}>CHICKEN CHIPOTLE BURGER</Text>
              <Text style={styles.menuItemDescription}>Chicken Chipotle Burger with regular fries</Text>
            </View>
            <View style={styles.menuItemPrice}>
              <Text style={styles.priceText}>Rs 650</Text>
              <TouchableOpacity>
                <Ionicons name="cart-outline" size={24} color="#32B768" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.menuItem}>
            <Image source={require('../assets/image15.png')} style={styles.menuItemImage} />
            <View style={styles.menuItemDetails}>
              <Text style={styles.menuItemName}>CHICKEN JALAPENO BURGER</Text>
              <Text style={styles.menuItemDescription}>Chicken Chipotle Burger with regular fries</Text>
            </View>
            <View style={styles.menuItemPrice}>
              <Text style={styles.priceText}>Rs 650</Text>
              <TouchableOpacity>
                <Ionicons name="cart-outline" size={24} color="#32B768" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Add more menu items dynamically */}
        </View>
      </ScrollView>


      {/* Bottom Navigation Bar */}
      <View style={styles.navigationBar}>
        <Ionicons name="home" size={24} color="green" />
        <Ionicons name="search" size={24} color="gray" />
        <MaterialIcons name="bookmark-outline" size={24} color="gray" />
        <Ionicons name="person-outline" size={24} color="gray" />
      </View>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center', // Centers the title horizontally
    height: 100,
    width:400,
    paddingTop: 50,
    backgroundColor: '#32B768',
    position: 'relative', // Required for absolute positioning
  },
  backButton: {
    paddingTop:15,
    position: 'absolute', // Places the back button on the left
    left: 16,
    top: 50, // Aligns with paddingTop
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  infoContainer: {
    marginTop: 16,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  restaurantName: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  reserveText: {
    color: '#32B768',
    fontWeight: 'bold',
  },
  restaurantAddress: {
    marginTop: 4,
    color: 'gray',
    fontSize: 14,
  },
  restaurantImage: {
    width: '100%',
    height: 200,
    marginTop: 16,
    borderRadius: 8,
  },
  statusContainer: {
    marginTop: 12,
  },
  status: {
    fontSize: 14,
    color: 'green',
  },
  timings: {
    fontSize: 14,
    color: 'gray',
  },
  visitLink: {
    fontSize: 14,
    color: '#1e90ff',
    marginTop: 4,
  },
  menuContainer: {
    marginTop: 24,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  customizeText: {
    color: '#1e90ff',
  },
  categories: {
    marginTop: 12,
    flexDirection: 'row',
  },
  categoryButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#f2f2f2',
    borderRadius: 20,
    marginRight: 8,
  },
  activeCategory: {
    backgroundColor: '#32B768',
  },
  categoryText: {
    color: '#000',
  },
  categoryTextActive: {
    color: '#fff',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    marginTop: 16,
  },
  menuItemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  menuItemDetails: {
    flex: 1,
    marginLeft: 16,
  },
  menuItemName: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  menuItemDescription: {
    fontSize: 14,
    color: 'gray',
  },
  menuItemPrice: {
    alignItems: 'center',
  },
  priceText: {
    fontWeight: 'bold',
    color: '#32B768',
  },
  bookingButton: {
    backgroundColor: '#32B768',
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookingText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 20,
    paddingBottom:13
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

export default RestaurantDetailsScreen;