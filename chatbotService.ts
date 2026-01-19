import axios from "axios";

const BASE_URL = "http://localhost:5000/api/chatbot";

export const sendMessageToChatbot = async (message: string) => {
  try {
    const response = await axios.post(`${BASE_URL}/ask`, { message });
    return response.data.response;
  } catch (error) {
    console.error("Error communicating with chatbot:", error);
    throw error;
  }
};
