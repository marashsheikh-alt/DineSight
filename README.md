# DineSight

A mobile application that connects restaurants and home chefs with their community, enabling real-time engagement, AI-powered meal recommendations, and valuable feedback collection to enhance the dining experience.

## 🚀 Features

- **Real-time Posts**: Share food experiences and updates with the community
- **AI-Powered Recommendations**: Personalized meal suggestions powered by Google Gemini AI
- **Restaurant Discovery**: Find and explore restaurants with Google Maps integration
- **Custom Meal Requests**: Request personalized meals from restaurants
- **Push Notifications**: Stay updated with real-time notifications
- **User Authentication**: Secure authentication with Clerk
- **Profile Management**: Customize your profile and view order history

## 🛠️ Tech Stack

### Frontend
- **React Native** with **Expo SDK 54** for cross-platform mobile development
- **TypeScript** for type safety
- **Expo Router** for navigation
- **React Navigation** for screen management

### Backend
- **Node.js** with **Express.js** for API services
- **Python Flask** service for AI chatbot powered by Google Gemini AI
- **Firebase Firestore** for real-time database
- **Firebase Storage** for media management

### Services & Integrations
- **Clerk** for authentication
- **Google Maps API** for location services
- **Expo Notifications** for push notifications
- **Expo Location** for location tracking

## 📋 Prerequisites

- Node.js >= 20.19.4
- npm or yarn
- Expo CLI
- EAS CLI (for building production apps)
- iOS Simulator (for iOS development) or Android Studio (for Android development)

## 🔧 Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd DineSight-main
```

2. Install dependencies:
```bash
npm install
# or
yarn install
```

3. Set up environment variables:
Create a `.env` file in the root directory with the following variables:
```
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_key
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_key
EXPO_PUBLIC_GOOGLE_GEMINI_API_KEY=your_gemini_key
EXPO_PUBLIC_BACKEND_API_URL=your_backend_url
```

4. Configure Firebase:
- Add `google-services.json` for Android
- Add `GoogleService-Info.plist` for iOS

## 🏃 Running the App

### Development
```bash
npm start
# or
yarn start
```

### iOS
```bash
npm run ios
# or
yarn ios
```

### Android
```bash
npm run android
# or
yarn android
```

## 📱 Building for Production

### Using EAS Build
```bash
# Install EAS CLI if not already installed
npm install -g eas-cli

# Login to your Expo account
eas login

# Build for Android (APK)
eas build --platform android --profile production

# Build for iOS
eas build --platform ios --profile production
```

## 📁 Project Structure

```
DineSight-main/
├── app/                    # Main application code
│   ├── (auth)/            # Authentication screens
│   ├── Admin/             # Admin panel screens
│   ├── Chatbot/           # AI chatbot interface
│   ├── components/        # Reusable components
│   ├── context/           # React context providers
│   ├── Customize/         # Meal customization screens
│   ├── GoogleMaps/        # Maps integration
│   ├── Home/              # Home screen
│   ├── Posts/             # Social posts screen
│   ├── Profile/           # User profile
│   ├── Restaurant/        # Restaurant details
│   └── services/          # API service functions
├── assets/                # Images and static assets
├── backend/               # Node.js backend server
├── chatbot/               # Python Flask chatbot service
└── app.json              # Expo configuration
```

## 🔐 Environment Variables

The following environment variables need to be configured in `eas.json` for production builds:

- `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`: Clerk authentication key
- `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`: Google Maps API key
- `EXPO_PUBLIC_GOOGLE_GEMINI_API_KEY`: Google Gemini AI API key
- `EXPO_PUBLIC_BACKEND_API_URL`: Backend API URL

## 🎨 App Configuration

- **Theme**: Light mode only (forced across all screens)
- **Orientation**: Portrait only
- **Platforms**: iOS and Android

## 📝 Scripts

- `npm start`: Start Expo development server
- `npm run android`: Run on Android device/emulator
- `npm run ios`: Run on iOS simulator
- `npm run web`: Run on web browser

## 🤝 Contributing

This project follows Agile SCRUM methodologies. For contributions, please follow the existing code style and submit pull requests for review.

## 📄 License

Private project - All rights reserved

## 👤 Owner

maaziqbal631

---

Built with ❤️ using React Native and Expo
