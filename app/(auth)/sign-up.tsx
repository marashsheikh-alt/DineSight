import React, { useCallback, useState } from "react";
import { useSignIn, useSignUp } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import {
  Text,
  TextInput,
  View,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { Picker } from "@react-native-picker/picker";
import { db } from "../../firebaseConfig";
import { doc, setDoc, collection } from "firebase/firestore";
import { useUser } from "../context/UserContext";
import {
  registerForPushNotifications,
  savePushToken,
} from "../services/notificationService";

export default function Page() {
  const { signUp, setActive, isLoaded } = useSignUp();
  const [name, setName] = useState<string>("");
  const router = useRouter();
  const { setUser } = useUser();
  const [accountType, setAccountType] = useState<string>("");
  const [emailAddress, setEmailAddress] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [code, setCode] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [pendingVerification, setPendingVerification] =
    useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);

  const onSignUpPress = useCallback(async () => {
    if (!isLoaded) {
      setError("The app is still loading. Please try again later.");
      return;
    }

    if (!name || !emailAddress || !password) {
      setError("Email and password fields cannot be empty.");
      return;
    }

    try {
      await signUp.create({
        emailAddress,
        password,
        unsafeMetadata: {
          name: name,
        },
      });

      console.log("Preparing email verification for:", emailAddress);
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      console.log("Verification email sent successfully");
      setPendingVerification(true);
      setError(null);
      Alert.alert(
        "Verification Email Sent",
        `Please check your email (${emailAddress}) for the verification code. Don't forget to check your spam folder!`,
        [{ text: "OK" }]
      );
    } catch (err: any) {
      console.error("Error preparing email verification:", err);
      if (err.errors) {
        const passwordError = err.errors.find(
          (e: any) => e.code === "form_password_pwned"
        );
        const lengthError = err.errors.find(
          (e: any) => e.code === "form_password_length_too_short"
        );

        if (passwordError) {
          setError(
            "Your password has been found in a data breach. Please use a different password."
          );
        } else if (lengthError) {
          setError("Your password must be at least 8 characters long.");
        } else {
          const emailError = err.errors?.find(
            (e: any) =>
              e.code?.includes("email") ||
              e.message?.toLowerCase().includes("email")
          );
          if (emailError) {
            setError(
              `Email error: ${
                emailError.message ||
                "Unable to send verification email. Please check your Clerk dashboard settings."
              }`
            );
          } else {
            setError(
              `Sign-up failed: ${
                err.errors?.[0]?.message || "Please check your inputs."
              }`
            );
          }
        }
        return;
      }

      setError(
        `An unknown error occurred: ${err.message || "Please try again."}`
      );
    }
  }, [isLoaded, name, emailAddress, password, signUp]);

  const onResendCode = useCallback(async () => {
    if (!isLoaded) {
      setError("The app is still loading. Please try again later.");
      return;
    }

    setIsResending(true);
    setError(null);

    try {
      console.log("Resending verification code to:", emailAddress);
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      console.log("Verification code resent successfully");
      Alert.alert(
        "Code Resent",
        "A new verification code has been sent to your email. Please check your inbox and spam folder.",
        [{ text: "OK" }]
      );
    } catch (err: any) {
      console.error("Error resending verification code:", err);
      if (err.errors) {
        const errorMessage =
          err.errors[0]?.message || "Failed to resend code. Please try again.";
        setError(errorMessage);
      } else {
        setError("Failed to resend verification code. Please try again.");
      }
    } finally {
      setIsResending(false);
    }
  }, [isLoaded, emailAddress, signUp]);

  const onPressVerify = useCallback(async () => {
    if (!isLoaded) {
      setError("The app is still loading. Please try again later.");
      return;
    }

    if (!code) {
      setError("Please enter the verification code.");
      return;
    }

    setError(null);

    try {
      console.log("signUp object before verification:", signUp);
      const completeSignUp = await signUp.attemptEmailAddressVerification({
        code,
      });

      if (completeSignUp.status === "complete") {
        const userId = completeSignUp.createdUserId;

        if (userId) {
          try {
            console.log("Clerk user created with ID:", userId);

            // Request push notification permissions and get token
            console.log("Requesting notification permissions...");
            const pushToken = await registerForPushNotifications();
            console.log("Push token received:", pushToken);

            // Create the user document in Firestore with all relevant data
            // IMPORTANT: We use the Clerk userId as the document ID
            await setDoc(doc(db, "users", userId), {
              name, // This is the username/display name
              email: emailAddress,
              accountType,
              pushToken: pushToken || null,
              createdAt: new Date().toISOString(),
            });

            console.log("User document created successfully with ID:", userId);

            // If this is a restaurant account, create a restaurant document
            if (accountType === "restaurant") {
              try {
                const restaurantRef = doc(collection(db, "restaurants"), name);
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
                console.log("Restaurant document created successfully with ID:", name);
              } catch (restaurantError) {
                console.error("Error creating restaurant document:", restaurantError);
                // Don't fail the sign-up if restaurant document creation fails
                // The user can create it later via edit profile
              }
            }

            // Explicitly save the push token to ensure it's properly recorded
            if (pushToken) {
              console.log("Saving push token to user document...");
              await savePushToken(userId, pushToken);
            }

            // Set the active session
            await setActive({ session: completeSignUp.createdSessionId });

            setUser(name, emailAddress);

            // Navigate based on account type
            if (accountType === "restaurant") {
              router.replace("/Admin/restaurantprofile");
            } else {
              router.replace("/");
            }
          } catch (error: any) {
            console.error("Error during account creation:", error);

            // Check if it's a Firestore permissions error
            if (
              error?.code === "permission-denied" ||
              error?.message?.includes("permission")
            ) {
              setError(
                "Firestore permissions error. Please update your Firestore security rules in Firebase Console to allow writes to the 'users' collection."
              );
            } else {
              setError(
                `Failed to complete account setup: ${
                  error?.message || "Please try again."
                }`
              );
            }
          }
        } else {
          console.error("Error: createdUserId is null or undefined");
          setError("Could not complete registration. Please try again.");
        }
      } else {
        setError("Verification failed. Please ensure the code is correct.");
      }
    } catch (err: any) {
      if (err.errors) {
        const invalidCodeError = err.errors.find(
          (e: any) => e.code === "verification_code_invalid"
        );
        const expiredCodeError = err.errors.find(
          (e: any) => e.code === "verification_code_expired"
        );

        if (invalidCodeError) {
          setError("The verification code is invalid. Please try again.");
        } else if (expiredCodeError) {
          setError("The verification code has expired. Request a new code.");
        } else {
          setError("Verification failed. Please check the code and try again.");
        }
      } else {
        setError("An unknown error occurred. Please try again later.");
      }
    }
  }, [
    isLoaded,
    code,
    name,
    emailAddress,
    accountType,
    signUp,
    setUser,
    router,
  ]);

  return (
    <View style={styles.container}>
      {!pendingVerification && (
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#32B768" />
          </TouchableOpacity>
          <Text style={styles.title}>Sign Up</Text>
        </View>
      )}
      {pendingVerification && (
        <Text style={styles.title}>Verify Email</Text>
      )}
      {error && <Text style={styles.error}>{error}</Text>}

      {!pendingVerification && (
        <>
          <TextInput
            style={styles.input}
            value={name}
            placeholder="Full Name"
            placeholderTextColor="#000"
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            value={emailAddress}
            placeholder="Email..."
            placeholderTextColor="#000"
            onChangeText={setEmailAddress}
            keyboardType="email-address"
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
          {/* Account Type Dropdown */}
          <Text
            style={{
              marginBottom: 5,
              fontSize: 17,
              color: "gray",
              fontWeight: "700",
            }}
          >
            {" "}
            Select Account type{" "}
          </Text>
          <Picker
            selectedValue={accountType}
            onValueChange={(itemValue) => setAccountType(itemValue)}
            style={styles.picker}
            itemStyle={styles.pickerItemStyle}
          >
            <Picker.Item label="Select Account type" value="" color="#333" />
            <Picker.Item label="Customer" value="customer" color="#000" />
            <Picker.Item label="Restaurant" value="restaurant" color="#000" />
          </Picker>
          <TouchableOpacity style={styles.button} onPress={onSignUpPress}>
            <Text style={styles.buttonText}>Sign up</Text>
          </TouchableOpacity>
          <View style={styles.linkContainer}>
            <Text>Already have an Account?</Text>
            <TouchableOpacity onPress={() => router.push("/sign-in")}>
              <Text style={styles.linkHighlight}>Sign in</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.linkContainer}>
            <TouchableOpacity onPress={() => router.push("/")}>
              <Text style={styles.linkHighlight}>Go to Home</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {pendingVerification && (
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
            value={code}
            placeholder="Enter 6-digit verification code..."
            onChangeText={setCode}
            keyboardType="number-pad"
            maxLength={6}
          />
          <TouchableOpacity style={styles.button} onPress={onPressVerify}>
            <Text style={styles.buttonText}>Verify Email</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.resendButton,
              isResending && styles.resendButtonDisabled,
            ]}
            onPress={onResendCode}
            disabled={isResending}
          >
            <Text style={styles.resendButtonText}>
              {isResending ? "Resending..." : "Resend Code"}
            </Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    padding: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
  },
  backButton: {
    marginRight: 15,
    padding: 8,
  },
  linkHighlight: {
    color: "#32B768",
    fontWeight: "bold",
    marginLeft: 5,
  },
  linkContainer: {
    flexDirection: "row",
    marginTop: 15,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#32B768",
    marginBottom: 20,
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    width: "100%",
    padding: 12,
    marginBottom: 15,
    color: "#000",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    width: "100%",
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  passwordInput: {
    flex: 1,
    padding: 12,
    paddingRight: 8,
    color: "#000",
  },
  eyeIcon: {
    padding: 12,
    paddingLeft: 8,
  },
  button: {
    backgroundColor: "#32B768",
    paddingVertical: 12,
    borderRadius: 50,
    width: "100%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "bold",
  },
  error: {
    color: "#ef4444",
    marginBottom: 15,
    textAlign: "center",
  },
  picker: {
    width: "100%",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    marginBottom: 15,
    height: 60,
    color: "#000",
  },
  pickerItemStyle: {
    fontSize: 16,
    height: 60,
    color: "#000",
  },
  infoText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 5,
  },
  emailText: {
    fontSize: 16,
    color: "#32B768",
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 15,
  },
  resendButton: {
    marginTop: 15,
    paddingVertical: 10,
    alignItems: "center",
  },
  resendButtonDisabled: {
    opacity: 0.5,
  },
  resendButtonText: {
    color: "#32B768",
    fontSize: 14,
    fontWeight: "600",
  },
});
