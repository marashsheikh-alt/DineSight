import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useUser as useClerkUser, useAuth } from "@clerk/clerk-expo";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../firebaseConfig";

// Define the type of our context data
interface UserContextType {
  name: string | null;
  email: string | null;
  userName: string | null;
  accountType: string | null;
  isLoading: boolean;
  setUser: (name: string, email: string) => void;
}

// Create a context with default values
const UserContext = createContext<UserContextType>({
  name: null,
  email: null,
  userName: null,
  accountType: null,
  isLoading: true,
  setUser: () => {}, // Placeholder function
});

// Create a provider component
export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [accountType, setAccountType] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { user: clerkUser, isLoaded: clerkLoaded } = useClerkUser();
  const { isSignedIn } = useAuth();

  // Load user data from Clerk and Firestore on mount and when auth state changes
  useEffect(() => {
    const loadUserData = async () => {
      if (!clerkLoaded) {
        return; // Wait for Clerk to load
      }

      if (!isSignedIn || !clerkUser) {
        // User is not signed in, clear context
        setName(null);
        setEmail(null);
        setAccountType(null);
        setIsLoading(false);
        return;
      }

      try {
        // Get user data from Clerk
        const clerkEmail = clerkUser.emailAddresses?.[0]?.emailAddress || null;
        const clerkName = clerkUser.firstName || clerkUser.username || clerkEmail?.split("@")[0] || null;

        // Try to get additional data from Firestore
        try {
          const userDocRef = doc(db, "users", clerkUser.id);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            setName(userData.name || clerkName);
            setEmail(userData.email || clerkEmail);
            setAccountType(userData.accountType || null);
          } else {
            // Fallback to Clerk data if Firestore document doesn't exist
            setName(clerkName);
            setEmail(clerkEmail);
            setAccountType(null);
          }
        } catch (firestoreError) {
          console.error("Error loading user data from Firestore:", firestoreError);
          // Fallback to Clerk data
          setName(clerkName);
          setEmail(clerkEmail);
          setAccountType(null);
        }
      } catch (error) {
        console.error("Error loading user data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserData();
  }, [clerkUser, clerkLoaded, isSignedIn]);

  // Function to update user details (for manual updates)
  const setUser = (newName: string, newEmail: string) => {
    setName(newName);
    setEmail(newEmail);
  };

  return (
    <UserContext.Provider value={{ 
      name, 
      email, 
      userName: name,
      accountType,
      isLoading,
      setUser 
    }}>
      {children}
    </UserContext.Provider>
  );
};

// Custom hook for using the context
export const useUser = () => useContext(UserContext);

// Adding a default export to solve the warning
export default UserContext;
