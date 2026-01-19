import React from 'react';
import { View, Text, TextInput, Image, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { Ionicons, FontAwesome, MaterialIcons, Feather } from '@expo/vector-icons';

const posts = [
  {
    id: '1',
    userName: 'Usman Udin',
    time: '2 min ago',
    content: `One of my favourite burger brand from Karachi is now in Lahore Emporium, glad its near to my house.
Burger O'Clock - one of the most economical yet delicious burger place. I had their Party Box for 3 persons, which includes 6 sliders, 6 peri bites, 1 loaded fries, 3 dips, and 3 drinks.`,
    images: [
      require('../assets/burger1.png'),
      require('../assets/burger2.png'),
      require('../assets/burger3.png'),
    ],
    price: '#Rs2799',
  },
  {
    id: '2',
    userName: 'Asad Iqbal',
    time: '3 hrs ago',
    content: `Tried their Zinger Loaded Fries today, and it was amazing! Highly recommended for those who love spicy fries.`,
    images: [require('../assets/burger1.png')],
    price: '#Rs450',
  },
];

export default function HomeScreen() {
  const renderPost = ({ item }: { item: any }) => (
    <View style={styles.postCard}>
      <View style={styles.postHeader}>
        <Image source={require('../assets/Usman.png')} style={styles.postAvatar} />
        <View>
          <Text style={styles.userName}>{item.userName}</Text>
          <Text style={styles.postTime}>{item.time}</Text>
        </View>
      </View>
      <Text style={styles.postContent}>{item.content}</Text>
      {item.price && <Text style={styles.postPrice}>{item.price}</Text>}
      <View style={styles.postImages}>
        {item.images.map((image: any, index: number) => (
          <Image key={index} source={image} style={styles.postImage} />
        ))}
      </View>
      <View style={styles.postActions}>
        <TouchableOpacity>
          <Ionicons name="heart-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity>
          <Ionicons name="chatbubble-outline" size={24} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity>
          <Ionicons name="share-outline" size={24} color="#666" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity>
          <Ionicons name="menu" size={24} color="#000" />
        </TouchableOpacity>
        <View style={styles.location}>
          <Text style={styles.locationText}>Askari 11, Lahore</Text>
        </View>
        <TouchableOpacity>
          <Image source={require('../assets/restonboardlogo.png')} style={styles.profileAvatar} />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" />
        <TextInput placeholder="Search" style={styles.searchInput} />
      </View>

      {/* Share Experience Section */}
      <View style={styles.shareExperience}>
        <View style={styles.share1}>
        <Image source={require('../assets/restonboardlogo.png')} style={styles.shareAvatar} />
        <TextInput placeholder="Share your experience" style={styles.shareInput} />
        </View>
        <View style={styles.shareOptions}>
            <TouchableOpacity style={styles.shareOption}>
             <Ionicons name="image-outline" size={18} color="#fff" />
             <Text style={styles.shareText}>Image</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareOption}>
             <Ionicons name="location-outline" size={18} color="#fff" />
             <Text style={styles.shareText}>Location</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareOption}>
             <FontAwesome name="at" size={18} color="#fff" />
             <Text style={styles.shareText}>Mention</Text>
            </TouchableOpacity>
        </View>

      </View>

      {/* Posts Section */}
      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
      />

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity>
          <Ionicons name="home" size={28} color="#32B768" />
        </TouchableOpacity>
        <TouchableOpacity>
          <MaterialIcons name="event-note" size={28} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity>
          <Feather name="message-square" size={28} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity>
          <Ionicons name="person-outline" size={28} color="#666" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F6F6',
    marginTop:50,
    paddingBottom: 20, // Prevent bottom overlap
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    elevation: 5,
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
  },
  profileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    backgroundColor: '#EAEAEA',
    margin: 16,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  searchInput: {
    marginLeft: 8,
    fontSize: 16,
    flex: 1,
  },
  shareExperience: {
    flexDirection: 'column',
    backgroundColor: '#88D2A6',
    padding: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  shareAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 8,
  },
  shareInput: {
    flex: 1,
    backgroundColor: '#E5EBE5',
    borderRadius: 8,
    padding: 10,
    fontSize: 16,
  },
  shareOptions: {
    justifyContent:'space-around',
    paddingTop:6,
    flexDirection: 'row',
    marginLeft:8,
  },
  shareOption: {
    flexDirection:'row',
    marginTop:8,
    marginHorizontal: 28,
    alignItems: 'center',
  },
  shareText: {

    color: '#fff',
    fontSize: 14,
    margin: 4,
  },
  share1: {
    flexDirection: 'row',
  },
  postCard: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    elevation: 2,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  postAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 8,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  postTime: {
    fontSize: 12,
    color: '#666',
  },
  postContent: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    color: '#333',
  },
  postPrice: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: 'bold',
    color: '#32B768',
  },
  postImages: {
    flexDirection: 'row',
    marginTop: 12,
  },
  postImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 8,
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 12,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 12,
    backgroundColor: '#fff',
    elevation: 8,
  },
});
