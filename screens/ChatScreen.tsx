// App.tsx
import React, { useState } from "react";
import { View, Text, TextInput, Button, ScrollView } from "react-native";
import axios from "axios";

export default function App() {
  const [userId, setUserId] = useState("user123");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<string[]>([]);

  const handleSend = async () => {
    try {
      const response = await axios.post("http://localhost:3000/chat", {
        user_id: userId,
        user_input: input,
      });

      const botResponse = response.data.response;
      setMessages([...messages, `You: ${input}`, `Bot: ${botResponse}`]);
      setInput("");
    } catch (error) {
      console.error("Error:", error);
    }
  };

  return (
    <View style={{ padding: 20 }}>
      <ScrollView>
        {messages.map((msg, index) => (
          <Text key={index} style={{ marginBottom: 10 }}>
            {msg}
          </Text>
        ))}
      </ScrollView>
      <TextInput
        style={{
          height: 40,
          borderColor: "gray",
          borderWidth: 1,
          marginBottom: 10,
          paddingHorizontal: 10,
        }}
        placeholder="Type your message"
        value={input}
        onChangeText={setInput}
      />
      <Button title="Send" onPress={handleSend} />
    </View>
  );
}
