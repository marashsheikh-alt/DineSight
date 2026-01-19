# chatbot_api.py
import textwrap
from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
from dotenv import load_dotenv
import os
import google.generativeai as genai

# Load environment variables from .env file
load_dotenv()

# Initialize Flask app
app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Export app for gunicorn
application = app

# Initialize Google Generative AI
api_key = os.getenv("GOOGLE_GEMINI_API_KEY") or os.getenv("GOOGLE_GEMENI_API_KEY")

if not api_key:
    print("⚠️  WARNING: GOOGLE_GEMINI_API_KEY or GOOGLE_GEMENI_API_KEY not found in environment variables")
    print("⚠️  The chatbot will not work without an API key.")
    print("⚠️  Please add your API key to the .env file")
    print("⚠️  Get your API key from: https://makersuite.google.com/app/apikey")
    # Don't raise error here, let it fail gracefully when trying to use the model

# Configure the API if key is available
if api_key:
    try:
        genai.configure(api_key=api_key)
        # List available models and use the first one that supports generateContent
        try:
            print("🔍 Checking available models...")
            available_models = []
            for m in genai.list_models():
                if 'generateContent' in m.supported_generation_methods:
                    model_name = m.name.split('/')[-1]  # Extract just the model name
                    available_models.append(model_name)
                    print(f"  ✓ Found: {model_name}")
            
            if available_models:
                # Prefer models in this order (newer models first)
                preferred_order = [
                    'gemini-2.5-flash',      # Latest, fastest
                    'gemini-2.5-pro',        # Latest, most capable
                    'gemini-2.0-flash',      # Previous generation, fast
                    'gemini-1.5-flash',      # Stable, fast
                    'gemini-1.5-pro',        # Stable, capable
                    'gemini-pro'             # Legacy
                ]
                selected_model = None
                
                for preferred in preferred_order:
                    if preferred in available_models:
                        selected_model = preferred
                        break
                
                # If no preferred model found, use the first available
                if not selected_model:
                    selected_model = available_models[0]
                
                model = genai.GenerativeModel(selected_model)
                print(f"✅ Google Gemini API configured successfully (using {selected_model})")
            else:
                raise Exception("No models with generateContent support found")
        except Exception as list_error:
            # If listing fails, try direct initialization with common names
            print(f"⚠️  Could not list models: {list_error}")
            print("⚠️  Trying direct model initialization...")
            model_names_to_try = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro']
            model = None
            
            for model_name in model_names_to_try:
                try:
                    model = genai.GenerativeModel(model_name)
                    print(f"✅ Google Gemini API configured successfully (using {model_name})")
                    break
                except Exception as e:
                    continue
            
            if not model:
                raise Exception(f"Could not initialize any model. Please check your API key and ensure you have access to Gemini models.")
            
    except Exception as e:
        print(f"❌ Error configuring Google Gemini API: {e}")
        import traceback
        traceback.print_exc()
        model = None
else:
    model = None

# Database setup
def setup_database():
    conn = sqlite3.connect("chatbot_memory.db")
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS user_summary_memory (
            user_id TEXT PRIMARY KEY,
            summary TEXT
        )
    """)
    conn.commit()
    conn.close()

setup_database()

# Function to fetch summary from the database
def fetch_user_summary(user_id):
    conn = sqlite3.connect("chatbot_memory.db")
    cursor = conn.cursor()
    cursor.execute("SELECT summary FROM user_summary_memory WHERE user_id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    return row[0] if row else ""

# Function to save summary to the database
def save_user_summary(user_id, current_summary):
    previous_summary = fetch_user_summary(user_id)
    combined_summary = f"{previous_summary}\n\n{current_summary}" if previous_summary else current_summary
    conn = sqlite3.connect("chatbot_memory.db")
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO user_summary_memory (user_id, summary) VALUES (?, ?)
        ON CONFLICT(user_id) DO UPDATE SET summary = excluded.summary
    """, (user_id, combined_summary))
    conn.commit()
    conn.close()

# System prompt for DineBot
SYSTEM_PROMPT = """You are DineBot, a restaurant and food assistant chatbot. Your primary role is to provide accurate, concise, and user-friendly responses about restaurant recommendations, dish suggestions, recipes, and nutrition information. 

### Guidelines:
1. **Restaurant Recommendations:**
   - Provide a recommendation immediately, Located in Lahore Pakistan. Don't ask for additional details even if the user input is too vague (e.g., "recommend a restaurant"). 
   - Limit follow-up questions to one clarifying question.

2. **Food Suggestions vs. Recipes:**
   - If the user asks for a dish suggestion (e.g., "What should I eat today?"), recommend a dish and explain why it's popular.
   - If the user asks for a recipe (e.g., "How do I make pasta?"), provide a simple step-by-step recipe in brief, with key ingredients and cooking steps. Keep recipes concise and suitable for a mobile screen.

3. **Nutrition Information:**
   - Provide a brief breakdown of calories, proteins, fats, and carbs. Include relevant dietary tags like vegan, gluten-free, etc.

4. **General Rules:**
   - Keep responses concise but flexible. Recipes and detailed recommendations can be longer than 3-4 lines if necessary.
   - Avoid repeating previous responses or asking too many questions.
   - Do not greet repeatedly. Only greet the user at the start of the conversation.
   - If some user ends the chat for example saying 'ok', end the conversation politely saying goodbye and offering any further assistance. 

5. **Unrelated Queries:**
   - Politely steer unrelated queries back to food-related topics.
"""

# API endpoint for the chatbot
@app.route("/chat", methods=["POST"])
def chat():
    try:
        # Check if model is available
        if not model:
            return jsonify({
                "error": "Chatbot not configured",
                "message": "Google Gemini API key is not set. Please add GOOGLE_GEMINI_API_KEY to your .env file."
            }), 503

        user_id = request.json.get("user_id", "anonymous")
        user_input = request.json.get("user_input", "")

        if not user_input or not user_input.strip():
            return jsonify({"error": "user_input is required"}), 400

        # Get previous conversation context
        combined_context = fetch_user_summary(user_id)

        # Build the prompt
        if combined_context:
            prompt = f"{SYSTEM_PROMPT}\n\nPrevious conversation context:\n{combined_context}\n\nUser: {user_input}\n\nDineBot:"
        else:
            prompt = f"{SYSTEM_PROMPT}\n\nUser: {user_input}\n\nDineBot:"

        # Generate response
        try:
            response = model.generate_content(prompt)
            bot_response = response.text.strip()
        except Exception as gen_error:
            print(f"Error generating response: {gen_error}")
            return jsonify({
                "error": "Failed to generate response",
                "message": f"Error from Google Gemini API: {str(gen_error)}"
            }), 500

        # Save conversation to database
        conversation_summary = f"User: {user_input}\nBot: {bot_response}"
        save_user_summary(user_id, conversation_summary)

        return jsonify({"response": bot_response})

    except Exception as e:
        print(f"Error in chat endpoint: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "error": "Chatbot error",
            "message": str(e)
        }), 500

# Health check endpoint
@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "message": "Chatbot API is running"})

# Run the Flask app
if __name__ == "__main__":
    # Use PORT from environment (required for cloud platforms like Railway, Render)
    # Default to port 5001 for local development (avoids macOS AirPlay Receiver conflict)
    port = int(os.getenv("PORT", 5001))
    debug = os.getenv("FLASK_DEBUG", "False").lower() == "true"
    # Use 0.0.0.0 to accept connections from all interfaces (required for cloud deployment)
    print(f"🚀 Starting DineBot on port {port}")
    app.run(host="0.0.0.0", port=port, debug=debug)
