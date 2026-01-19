import React, { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardAvoidingView, Platform, Alert, SafeAreaView, StatusBar, ActivityIndicator } from "react-native";
import axios from "axios";
import { Ionicons,MaterialIcons } from '@expo/vector-icons';
import { useRouter } from "expo-router";
import { useUser } from "../context/UserContext";
import { useClerk } from "@clerk/clerk-expo";

// Get backend API URL from environment variable
// Falls back to production URL
const BACKEND_API_URL = process.env.EXPO_PUBLIC_BACKEND_API_URL || "https://dinesight-backend-production.up.railway.app";

export default function App() {
  const router = useRouter();
  const { name, userName } = useUser();
  const { user: clerkUser } = useClerk();
  // Use actual user ID from Clerk or fallback to username
  const userId = clerkUser?.id || userName || name || "anonymous";
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ sender: string; text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasWelcomed, setHasWelcomed] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const handleSend = async () => {
    if (input.trim() === "" || loading) return;

    // Add user message to the chat
    const userMessage = input.trim();
    setMessages((prevMessages) => [...prevMessages, { sender: "You", text: userMessage }]);
    setInput("");
    setLoading(true);

    try {
      const response = await axios.post(`${BACKEND_API_URL}/chat`, {
        user_id: userId,
        user_input: userMessage,
      }, {
        timeout: 30000, // 30 second timeout
      });

      // Handle different response formats
      let botResponse = "";
      if (response.data?.response) {
        botResponse = response.data.response;
      } else if (response.data?.message) {
        botResponse = response.data.message;
      } else if (typeof response.data === 'string') {
        botResponse = response.data;
      } else {
        botResponse = "I received your message, but I'm having trouble processing it. Please try again.";
      }

      setMessages((prevMessages) => [...prevMessages, { sender: "Bot", text: botResponse }]);
    } catch (error: any) {
      console.error("Chatbot error:", error);
      let errorMessage = "Sorry, I'm having trouble connecting. Please try again.";
      
      if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
        errorMessage = "Cannot connect to server. Please check your internet connection and ensure the backend is running.";
      } else if (error.response?.status === 503) {
        errorMessage = error.response.data?.message || "Chatbot service is currently unavailable. Please try again later.";
      } else if (error.response?.status === 504) {
        errorMessage = "The chatbot took too long to respond. Please try again.";
      } else if (error.response?.status === 500) {
        errorMessage = "Server error. Please try again later.";
      } else if (error.response?.status === 400) {
        errorMessage = error.response.data?.message || "Invalid request. Please try again.";
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = "Request timed out. Please try again.";
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.message || error.response.data.error;
      }
      
      setMessages((prevMessages) => [...prevMessages, { 
        sender: "Bot", 
        text: errorMessage 
      }]);
    } finally {
      setLoading(false);
    }
  };

  // Auto-scroll to the bottom when new messages are added
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages, loading]);

  // Add welcome message on first load
  useEffect(() => {
    if (!hasWelcomed && messages.length === 0) {
      setHasWelcomed(true);
      setMessages([{
        sender: "Bot",
        text: "Hello! I'm DineBot, your restaurant and food assistant. I can help you with restaurant recommendations, dish suggestions, recipes, and nutrition information. How can I assist you today?"
      }]);
    }
  }, [hasWelcomed, messages.length]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" backgroundColor="#51c27996" />
      {/* Header */}
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.push('/Home/home')}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Dine-Bot</Text>
        </View>
      </SafeAreaView>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.messagesContainer}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((msg, index) => (
          <View
            key={index}
            style={msg.sender === "You" ? styles.userBubble : styles.botBubble}
          >
            <Text style={msg.sender === "You" ? styles.userText : styles.botText}>{msg.text}</Text>
          </View>
        ))}
        {loading && (
          <View style={styles.botBubble}>
            <ActivityIndicator size="small" color="#585858" />
            <Text style={[styles.botText, { marginLeft: 10 }]}>DineBot is typing...</Text>
          </View>
        )}
      </ScrollView>
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type your message"
          placeholderTextColor="#000"
          value={input}
          onChangeText={setInput}
        />
        <TouchableOpacity 
          onPress={handleSend} 
          style={[styles.sendButton, (loading || !input.trim()) && styles.sendButtonDisabled]}
          disabled={loading || !input.trim()}
        >
          {loading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Ionicons name="send" size={20} color="white" />
          )}
        </TouchableOpacity>
      </View>

{/* Bottom Navigation Bar */}
<View style={styles.navigationBar}>
  <TouchableOpacity onPress={() => router.push("/")}>
    <Ionicons name="home" size={24} color="gray" />
  </TouchableOpacity>
  <TouchableOpacity onPress={() => router.push("/Chatbot/chatbot")}>
    <MaterialIcons name="smart-toy" size={30} color="green" />
  </TouchableOpacity>
  <TouchableOpacity onPress={() => router.push("/Posts/Posting")}>
    <MaterialIcons name="event-note" size={24} color="gray" />
  </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push("/Customize/CustomHome")}>
          <Ionicons name="restaurant" size={24} color="gray" />
        </TouchableOpacity>
  <TouchableOpacity onPress={() => router.push("/Profile/profile")}>
    <Ionicons name="person-outline" size={24} color="gray" />
  </TouchableOpacity>
</View>
    </KeyboardAvoidingView>
    
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  safeArea: {
    backgroundColor: '#51c27996',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    backgroundColor: '#51c27996',
    position: 'relative',
    paddingHorizontal: 16,
  },
  backButton: {
    position: 'absolute',
    left: 16,
    zIndex: 1,
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  messagesContainer: {
    padding: 20,
  },
  userBubble: {
    backgroundColor: "#51c27996",
    alignSelf: "flex-end",
    padding: 10,
    borderRadius: 20,
    marginBottom: 10,
    maxWidth: "80%",
  },
  botBubble: {
    backgroundColor: "#E0E0E0",
    alignSelf: "flex-start",
    padding: 10,
    borderRadius: 20,
    marginBottom: 10,
    maxWidth: "80%",
    flexDirection: "row",
    alignItems: "center",
  },
  userText: {
    color: "#fff",
  },
  botText: {
    color: "#585858",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingBottom:30,
    paddingVertical: 5,
    borderTopWidth: 1,
    borderTopColor: "#ccc",
    backgroundColor: "#fff",
    marginBottom:55,
  },
  input: {
    flex: 1,
    height: 40,
    borderColor: "#ccc",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 15,
    marginRight: 10,
    backgroundColor: "#f9f9f9",
    color: "#000",
  },
  sendButton: {
    backgroundColor: "#51c27996",
    borderRadius: 20,
    padding: 10,
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  sendButtonText: {
    color: "white",
    fontSize: 16,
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
});
