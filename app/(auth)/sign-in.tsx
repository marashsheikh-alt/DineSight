import React, { useCallback, useState } from 'react';
import { useSignIn,useAuth } from '@clerk/clerk-expo';
import { Link, useRouter } from 'expo-router';
import { Text, TextInput, View, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { db } from "../../firebaseConfig"; 
import { collection, query, where, getDocs } from "firebase/firestore";
import { useUser } from "../context/UserContext";
import { registerForPushNotifications, savePushToken } from '../services/notificationService';

export default function Page() {
  const { signIn, setActive, isLoaded } = useSignIn();
   const [name, setName] = useState<string>('');
  const router = useRouter();
  const { setUser } = useUser();
  const [selectedAccountType, setSelectedAccountType] = useState<string>(''); // Default to 'customer'
  const [emailAddress, setEmailAddress] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [needsSecondFactor, setNeedsSecondFactor] = useState<boolean>(false);
  const [mfaCode, setMfaCode] = useState<string>('');
  const [isResendingMfa, setIsResendingMfa] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { signOut } = useAuth(); 

  const onSignInPress = useCallback(async () => {
    if (!isLoaded) return;

    setError(null); // Reset error on new attempt

    try {
      console.log("Checking existing session...");
      await signOut();
      
      const signInAttempt = await signIn.create({
        identifier: emailAddress,
        password,
      });
      
      // Handle 2FA/MFA requirement
      if (signInAttempt.status === "needs_second_factor") {
        // Prepare email code for second factor
        await signInAttempt.prepareSecondFactor({
          strategy: "email_code",
        });
        setNeedsSecondFactor(true);
        setError(null);
        return;
      }
      
      if (signInAttempt.status !== "complete") {
        setError("Sign in failed. Please check your credentials.");
        console.error("Sign-in attempt response:", JSON.stringify(signInAttempt, null, 2));
        return;
      }
      setUser(name, emailAddress);

      // Step 2: Verify account type from Firestore
      const usersCollectionRef = collection(db, "users");
      const q = query(usersCollectionRef, where("email", "==", emailAddress));
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        setError("User not found in Firestore.");
        return;
      }
      const userDoc = querySnapshot.docs[0].data();
      const storedAccountType = userDoc.accountType;
      if (selectedAccountType !== storedAccountType) {
        setError("Account type mismatch. Please select the correct type.");
        return;
      }

      // Step 3: Set the session as active
      await setActive({ session: signInAttempt.createdSessionId });

      // Step 4: Register for push notifications and save token
      try {
        // Get the user ID from the query snapshot
        const userId = querySnapshot.docs[0].id;
        
        // Register for push notifications
        const pushToken = await registerForPushNotifications();
        
        // If we got a token, save it to Firestore
        if (pushToken) {
          await savePushToken(userId, pushToken);
        }
      } catch (error) {
        console.error("Error registering for push notifications:", error);
        // Continue with navigation even if push registration fails
      }

      // Step 5: If restaurant account, ensure restaurant document exists
      if (storedAccountType === "restaurant") {
        try {
          const { doc, getDoc, setDoc, collection } = await import("firebase/firestore");
          const restaurantRef = doc(collection(db, "restaurants"), name);
          const restaurantSnap = await getDoc(restaurantRef);
          
          if (!restaurantSnap.exists()) {
            // Create restaurant document if it doesn't exist
            await setDoc(restaurantRef, {
              userName: name,
              fullName: name,
              email: emailAddress,
              contactNumber: "",
              location: "",
              aboutUs: "",
              profile_pic: "",
              cover_pic: "",
              createdAt: new Date().toISOString(),
            });
            console.log("Restaurant document created during sign-in");
          }
        } catch (restaurantError) {
          console.error("Error ensuring restaurant document exists:", restaurantError);
          // Continue with navigation even if this fails
        }
        
        router.replace("/Admin/restaurantprofile");
      } else {
        router.replace("/Home/home");
      }
    } catch (err: any) {
      console.error("Sign-in error:", JSON.stringify(err, null, 2));

      if (err.errors) {
        const identifierError = err.errors.find((error: any) => error.code === "form_identifier_invalid");
        const passwordError = err.errors.find((error: any) => error.code === "form_password_incorrect");

        if (identifierError) {
          setError("User does not exist.");
        } else if (passwordError) {
          setError("Your password is incorrect.");
        } else {
          setError("Sign in failed.");
        }
      } else {
        setError("Unknown error occurred.");
      }
    }
  }, [isLoaded, emailAddress, password, selectedAccountType]);

  // Handle 2FA/MFA verification
  const onVerifyMfa = useCallback(async () => {
    if (!isLoaded || !signIn) return;

    if (!mfaCode) {
      setError("Please enter the verification code.");
      return;
    }

    setError(null);

    try {
      const completeSignIn = await signIn.attemptSecondFactor({
        strategy: "email_code",
        code: mfaCode,
      });

      if (completeSignIn.status !== "complete") {
        setError("Verification failed. Please check the code and try again.");
        return;
      }

      // Continue with normal sign-in flow
      setUser(name, emailAddress);

      // Verify account type from Firestore
      const usersCollectionRef = collection(db, "users");
      const q = query(usersCollectionRef, where("email", "==", emailAddress));
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        setError("User not found in Firestore.");
        return;
      }
      const userDoc = querySnapshot.docs[0].data();
      const storedAccountType = userDoc.accountType;
      if (selectedAccountType !== storedAccountType) {
        setError("Account type mismatch. Please select the correct type.");
        return;
      }

      // Set the session as active
      await setActive({ session: completeSignIn.createdSessionId });

      // Register for push notifications and save token
      try {
        const userId = querySnapshot.docs[0].id;
        const pushToken = await registerForPushNotifications();
        if (pushToken) {
          await savePushToken(userId, pushToken);
        }
      } catch (error) {
        console.error("Error registering for push notifications:", error);
      }

      // Navigate based on account type
      if (selectedAccountType === "restaurant") {
        router.replace("/Admin/restaurantprofile");
      } else {
        router.replace("/");
      }
    } catch (err: any) {
      console.error("MFA verification error:", err);
      if (err.errors) {
        const invalidCodeError = err.errors.find(
          (e: any) => e.code === "form_code_incorrect"
        );
        if (invalidCodeError) {
          setError("The verification code is incorrect. Please try again.");
        } else {
          setError("Verification failed. Please try again.");
        }
      } else {
        setError("An unknown error occurred. Please try again.");
      }
    }
  }, [isLoaded, signIn, mfaCode, name, emailAddress, selectedAccountType, setUser, setActive, router]);

  // Resend MFA code
  const onResendMfaCode = useCallback(async () => {
    if (!isLoaded || !signIn) return;

    setIsResendingMfa(true);
    setError(null);

    try {
      await signIn.prepareSecondFactor({
        strategy: "email_code",
      });
      setError(null);
    } catch (err: any) {
      console.error("Error resending MFA code:", err);
      setError("Failed to resend code. Please try again.");
    } finally {
      setIsResendingMfa(false);
    }
  }, [isLoaded, signIn]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {needsSecondFactor ? "Verify Code" : "Sign in"}
      </Text>
      {error && <Text style={styles.error}>{error}</Text>}

      {!needsSecondFactor ? (
        <>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            value={emailAddress}
            placeholder="Email..."
            placeholderTextColor="#000"
            onChangeText={setEmailAddress}
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            value={name}
            placeholder="Username"
            placeholderTextColor="#000"
            onChangeText={setName}
          />
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              value={password}
              placeholder="Password..."
              placeholderTextColor="#000"
              secureTextEntry={!showPassword}
              onChangeText={setPassword}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={24}
                color="#666"
              />
            </TouchableOpacity>
          </View>
          <Text style={{marginBottom:5,fontSize:17,color:'gray',fontWeight:'700'}}> Select Account type </Text>
          <Picker
            selectedValue={selectedAccountType}
            onValueChange={(itemValue) => setSelectedAccountType(itemValue)}
            style={styles.picker}
            itemStyle={styles.pickerItemStyle}
          >
            <Picker.Item label="Select Account type" value="" color="#333" />
            <Picker.Item label="Customer" value="customer" color="#000" />
            <Picker.Item label="Restaurant" value="restaurant" color="#000" />
          </Picker>
          <TouchableOpacity style={styles.button} onPress={onSignInPress}>
            <Text style={styles.buttonText}>Sign in</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.forgotPasswordButton}
            onPress={() => router.push('/forgot-password')}
          >
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>
          <View style={styles.linkContainer}>
            <Text style={styles.linkText}>Don't have an Account?</Text>
            <TouchableOpacity onPress={() => router.push('/sign-up')}>
              <Text style={styles.linkHighlight}>Sign up</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.linkContainer}>
            <TouchableOpacity onPress={() => router.push('/')}>
              <Text style={styles.linkHighlight}>Go to Home</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.infoText}>
            We've sent a verification code to:
          </Text>
          <Text style={styles.emailText}>{emailAddress}</Text>
          <Text style={styles.infoText}>
            Please check your inbox and spam folder.
          </Text>
          <TextInput
            style={styles.input}
            value={mfaCode}
            placeholder="Enter verification code..."
            onChangeText={setMfaCode}
            keyboardType="number-pad"
            maxLength={6}
          />
          <TouchableOpacity style={styles.button} onPress={onVerifyMfa}>
            <Text style={styles.buttonText}>Verify Code</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.resendButton, isResendingMfa && styles.resendButtonDisabled]}
            onPress={onResendMfaCode}
            disabled={isResendingMfa}
          >
            <Text style={styles.resendButtonText}>
              {isResendingMfa ? "Resending..." : "Resend Code"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              setNeedsSecondFactor(false);
              setMfaCode('');
              setError(null);
            }}
          >
            <Text style={styles.backButtonText}>← Back to Sign In</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#32B768',
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    width: '100%',
    padding: 12,
    marginBottom: 15,
    color: '#000',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    width: '100%',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  passwordInput: {
    flex: 1,
    padding: 12,
    paddingRight: 8,
    color: '#000',
  },
  eyeIcon: {
    padding: 12,
    paddingLeft: 8,
  },
  button: {
    backgroundColor: '#32B768',
    paddingVertical: 12,
    borderRadius: 50,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  error: {
    color: '#ef4444',
    marginBottom: 15,
    textAlign: 'center',
  },
  linkContainer: {
    flexDirection: 'row',
    marginTop: 15,
  },
  linkText: {
    color: '#32B768',
  },
  linkHighlight: {
    color: '#32B768',
    fontWeight: 'bold',
    marginLeft: 5,
  },
  picker: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    marginBottom: 15,
    height: 60,
    color: '#000',
  },
  pickerItemStyle: {
    fontSize: 16,
    height: 60,
    color: '#000',
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 5,
  },
  emailText: {
    fontSize: 16,
    color: '#32B768',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
  },
  resendButton: {
    marginTop: 15,
    paddingVertical: 10,
    alignItems: 'center',
  },
  resendButtonDisabled: {
    opacity: 0.5,
  },
  resendButtonText: {
    color: '#32B768',
    fontSize: 14,
    fontWeight: '600',
  },
  backButton: {
    marginTop: 20,
    paddingVertical: 10,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#32B768',
    fontSize: 14,
    fontWeight: '600',
  },
  forgotPasswordButton: {
    marginTop: 10,
    marginBottom: 5,
    alignSelf: 'flex-end',
  },
  forgotPasswordText: {
    color: '#32B768',
    fontSize: 14,
    fontWeight: '600',
  },
});
