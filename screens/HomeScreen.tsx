import React from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
} from "react-native";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";

const HomeScreen: React.FC = () => {
  const flashOffers = [
    { id: 1, title: "Flash Offer", description: "Hot deals with the best discounts.", image: require("../assets/burger.png") },
    { id: 2, title: "Hot Deal", description: "Enjoy the freshest meals today.", image: require("../assets/pizza.png") },
  ];

  const newArrivals = [
    { id: 1, name: "Chicken Biryani", location: "Karachi Naseeb Biryani, Lahore", image: require("../assets/chicken-biryani.png") },
    { id: 2, name: "Shinwari Karahi", location: "Charsi Tikka, Lahore", image: require("../assets/karahi.png") },
    { id: 3, name: "Chicken Karahi", location: "Amritsar Tikka, Lahore", image: require("../assets/karahi.png") },
  ];

  const restaurants = [
    {
      id: 1,
      name: "Masalawala",
      address: "9-e-2 Block 6-2 Gulberg III, Lahore",
      image: require("../assets/masalawala.png"),
    },
    {
        id: 2,
        name: "Masalawala",
        address: "9-e-2 Block 6-2 Gulberg III, Lahore",
        image: require("../assets/masalawala.png"),
    },
  ];

  return (
    <View style={styles.container}>
        
      {/* Header Section */}
      <View style={styles.header}>
        <Ionicons name="menu" size={24} color="black" />
        <View style={styles.location}>
          <Ionicons name="location-outline" size={20} color="green" />
          <Text style={styles.locationText}>Askari 11, Lahore</Text>
        </View>
        <Image source={require("../assets/restonboardlogo.png")} style={styles.profileImage} />
      </View>

      <ScrollView style={styles.content}>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={24} color="gray" />
        <TextInput
          placeholder="Search"
          placeholderTextColor="gray"
          style={styles.searchInput}
        />
      </View>

      {/* Flash Offers Section */}
      <View style={styles.flashOfferContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {flashOffers.map((offer) => (
            <TouchableOpacity key={offer.id} style={styles.flashOfferCard}>
              <View style={styles.flashOfferInfo}>
                <Text style={styles.flashOfferTitle}>{offer.title}</Text>
                <Text style={styles.flashOfferDescription}>
                  {offer.description}
                </Text>
              </View>
              <Image source={offer.image} style={styles.flashOfferImage} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Today's New Arrivals Section */}
      <View style={styles.todayNewArrivableContainer}>
        <Text style={styles.sectionTitle}>Today New Arrival</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {newArrivals.map((item) => (
            <View key={item.id} style={styles.card}>
              <Image source={item.image} style={styles.cardImage} />
              <Text style={styles.cardTitle}>{item.name}</Text>
              <View style={styles.cardLocation}>
                <Ionicons name="location-sharp" size={16} color="green" />
                <Text style={styles.cardLocationText}>{item.location}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      {/* Booking Restaurant Section */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Booking Restaurant</Text>
        {restaurants.map((restaurant) => (
          <TouchableOpacity key={restaurant.id} style={styles.restaurantCard}>
            <Image source={restaurant.image} style={styles.restaurantImage} />
            <View style={styles.restaurantInfo}>
              <Text style={styles.restaurantName}>{restaurant.name}</Text>
              <Text style={styles.restaurantAddress}>{restaurant.address}</Text>
            </View>
            <TouchableOpacity style={styles.bookButton}>
              <Text style={styles.bookButtonText}>Book</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        ))}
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
    marginTop:50,
    flex: 1,
    backgroundColor: '#fff',
    paddingBottom: 20, // Prevent bottom overlap
  },
  content: {
    flex: 1, // Makes the ScrollView take up available space
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  location: {
    flexDirection: "row",
    alignItems: "center",
  },
  locationText: {
    marginLeft: 4,
    color: "green",
    fontWeight: "600",
  },
  profileImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f2f2f2",
    borderRadius: 8,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 8,
    paddingVertical:8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    color: "gray",
  },
  sectionContainer: {
    marginTop: 20,
    paddingHorizontal: 16,
    height:100
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  flashOfferCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#51c27996",
    borderRadius: 10,
    marginRight: 16,
    paddingVertical: 16,
    paddingLeft:16,
  },
  flashOfferInfo: {
    flex: 1, // Ensures the container takes up available space
    maxWidth: 180, // Set a maximum width to limit the text's width
  },
  flashOfferTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  flashOfferDescription: {
    color: "white",
    marginTop: 4,
    fontSize: 15,
    lineHeight: 18, // Add line height for better readability
    overflow: "hidden", // Prevents text overflow
    paddingRight:20
  },
  flashOfferImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  card: {
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    marginRight: 16,
    padding: 8,
    width: 180,
    paddingBottom:20,
  },
  cardImage: {
    marginHorizontal:16,
    width: 130,
    height: 110,
    borderRadius: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 8,
  },
  cardLocation: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  cardLocationText: {
    marginLeft: 4,
    color: "gray",
    fontSize: 12,
  },
  restaurantCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f2f2f2",
    borderRadius: 8,
    marginTop: 16,
    padding: 12,
  },
  restaurantImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  restaurantInfo: {
    flex: 1,
    marginLeft: 12,
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: "bold",
  },
  restaurantAddress: {
    color: "gray",
    marginTop: 4,
    fontSize: 12,
  },
  bookButton: {
    backgroundColor: "green",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
  },
  bookButtonText: {
    color: "#fff",
    fontWeight: "bold",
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
  flashOfferContainer: {
    height:110,
    marginLeft:16,
    marginTop: 16,
    marginBottom: 16, // Space below Flash Offers
  },
  todayNewArrivableContainer: {
    height:220,
    marginTop: 16,
    paddingHorizontal: 16,
    marginBottom: 16, // Add margin between sections
  },
  bookingRestaurantContainer: {
    marginTop: 16, // Space between "New Arrival" and "Booking Restaurant"
    paddingHorizontal: 16,
  },
});

export default HomeScreen;
