import React ,{ useCallback }from 'react';
import { SignedIn, SignedOut, useClerk,useAuth} from '@clerk/clerk-expo';
import {useRouter,usePathname } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useEffect,useState } from "react";
import { app,db, storage } from "../firebaseConfig";
import { collection, addDoc, getDocs } from "firebase/firestore";
import { useUser } from "./context/UserContext";

export default function Page() {
  const router = useRouter();
  const pathname = usePathname();
  const { accountType, isLoading } = useUser();
  const { isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted && isSignedIn && pathname === "/" && !isLoading) {
      // Redirect based on account type
      // The AuthGuard will also handle this, but this is a backup
      if (accountType === "restaurant") {
        router.replace("/Admin/restaurantprofile");
      } else {
        router.replace("/Home/home");
      }
    }
  }, [isMounted, isSignedIn, pathname, router, accountType, isLoading]);

  return (
    <View style={styles.container}>
      {/* Show the Welcome Screen when the user is signed out */}
      <SignedOut>
        <View style={styles.container}>
          {/* Icon Section */}
          <View style={styles.iconContainer}>
            <Image
              source={require('../assets/welcome-img.png')}
              style={styles.icon}
            />
          </View>

          {/* Text Section */}
          <Text style={styles.title}>Welcome</Text>
          <Text style={styles.subtitle}>
            Before Enjoying Foodmedia Services{'\n'}Please Register First
          </Text>

          {/* Buttons Section */}
            <TouchableOpacity style={styles.createAccountButton} onPress={() => router.push('/sign-up')}>
              <Text style={styles.buttonText}>Create Account</Text>
            </TouchableOpacity>
          

            <TouchableOpacity style={styles.loginButton} onPress={() => router.push('/sign-in')}>
              <Text style={styles.buttonText}>Login</Text>
            </TouchableOpacity>
          
          {/* Terms and Conditions */}
          <Text style={styles.footerText}>
            By Logging In Or Registering, You Have Agreed To{' '}
            <Text style={styles.linkText}>The Terms And Conditions</Text> And{' '}
            <Text style={styles.linkText}>Privacy Policy</Text>.
          </Text>
        </View>
      </SignedOut>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  iconContainer: {
    marginBottom: 20,
  },
  icon: {
    width: 220,
    height: 210,
    resizeMode: 'contain',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
    marginTop: 20,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#7a7a7a',
    textAlign: 'center',
    marginBottom: 30,
  },
  createAccountButton: {
    marginTop: 70,
    backgroundColor: '#32B768',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginBottom: 15,
    width: 220,
  },
  loginButton: {
    backgroundColor: '#32B768',
    paddingVertical: 15,
    paddingHorizontal: 60,
    borderRadius: 10,
    width: 220,
  },
  logoutButton: {
    backgroundColor: '#32B768',
    marginTop: 16,
    paddingVertical: 8,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  logoutButtonText: {
    color: '#ffffff',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#7a7a7a',
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 30,
  },
  linkText: {
    color: '#4CAF50',
    textDecorationLine: 'underline',
  },
});
