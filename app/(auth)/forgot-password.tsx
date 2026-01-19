import React, { useCallback, useState } from 'react';
import { useSignIn } from '@clerk/clerk-expo';
import { useRouter } from 'expo-router';
import { Text, TextInput, View, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ForgotPasswordPage() {
  const { signIn, isLoaded } = useSignIn();
  const router = useRouter();
  const [emailAddress, setEmailAddress] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);
  const [step, setStep] = useState<'email' | 'code' | 'password'>('email');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Step 1: Request password reset code
  const onRequestReset = useCallback(async () => {
    if (!isLoaded || !signIn) return;

    if (!emailAddress.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: emailAddress,
      });

      setStep('code');
      Alert.alert(
        'Reset Code Sent',
        `We've sent a password reset code to ${emailAddress}. Please check your inbox and spam folder.`,
        [{ text: 'OK' }]
      );
    } catch (err: any) {
      console.error('Password reset error:', err);
      if (err.errors) {
        const identifierError = err.errors.find(
          (e: any) => e.code === 'form_identifier_not_found'
        );
        if (identifierError) {
          setError('No account found with this email address.');
        } else {
          setError(err.errors[0]?.message || 'Failed to send reset code. Please try again.');
        }
      } else {
        setError('Failed to send reset code. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [isLoaded, signIn, emailAddress]);

  // Step 2: Verify reset code
  const onVerifyCode = useCallback(async () => {
    if (!isLoaded || !signIn) return;

    if (!code.trim()) {
      setError('Please enter the verification code.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code: code.trim(),
      });

      if (result.status === 'needs_new_password') {
        setStep('password');
        Alert.alert('Code Verified', 'Please enter your new password.');
      } else {
        setError('Verification failed. Please check the code and try again.');
      }
    } catch (err: any) {
      console.error('Code verification error:', err);
      if (err.errors) {
        const invalidCodeError = err.errors.find(
          (e: any) => e.code === 'form_code_incorrect'
        );
        const expiredCodeError = err.errors.find(
          (e: any) => e.code === 'form_code_expired'
        );

        if (invalidCodeError) {
          setError('The verification code is incorrect. Please try again.');
        } else if (expiredCodeError) {
          setError('The verification code has expired. Please request a new one.');
        } else {
          setError(err.errors[0]?.message || 'Verification failed. Please try again.');
        }
      } else {
        setError('Verification failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [isLoaded, signIn, code]);

  // Step 3: Reset password
  const onResetPassword = useCallback(async () => {
    if (!isLoaded || !signIn) return;

    if (!newPassword.trim()) {
      setError('Please enter a new password.');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please try again.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await signIn.resetPassword({
        password: newPassword,
      });

      if (result.status === 'complete') {
        Alert.alert(
          'Password Reset Successful',
          'Your password has been reset successfully. You can now sign in with your new password.',
          [
            {
              text: 'OK',
              onPress: () => {
                router.push('/sign-in');
              },
            },
          ]
        );
      } else {
        setError('Failed to reset password. Please try again.');
      }
    } catch (err: any) {
      console.error('Password reset error:', err);
      if (err.errors) {
        const passwordError = err.errors.find(
          (e: any) => e.code === 'form_password_pwned'
        );
        const lengthError = err.errors.find(
          (e: any) => e.code === 'form_password_length_too_short'
        );

        if (passwordError) {
          setError('This password has been found in a data breach. Please use a different password.');
        } else if (lengthError) {
          setError('Password must be at least 8 characters long.');
        } else {
          setError(err.errors[0]?.message || 'Failed to reset password. Please try again.');
        }
      } else {
        setError('Failed to reset password. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [isLoaded, signIn, newPassword, confirmPassword, router]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#32B768" />
        </TouchableOpacity>
        <Text style={styles.title}>
          {step === 'email' && 'Forgot Password'}
          {step === 'code' && 'Verify Code'}
          {step === 'password' && 'Reset Password'}
        </Text>
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      {step === 'email' && (
        <>
          <Text style={styles.infoText}>
            Enter your email address and we'll send you a code to reset your password.
          </Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            value={emailAddress}
            placeholder="Email address..."
            placeholderTextColor="#000"
            onChangeText={setEmailAddress}
            keyboardType="email-address"
            editable={!isLoading}
          />
          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={onRequestReset}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Sending...' : 'Send Reset Code'}
            </Text>
          </TouchableOpacity>
        </>
      )}

      {step === 'code' && (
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
            placeholder="Enter verification code..."
            placeholderTextColor="#000"
            onChangeText={setCode}
            keyboardType="number-pad"
            maxLength={6}
            editable={!isLoading}
          />
          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={onVerifyCode}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Verifying...' : 'Verify Code'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.resendButton}
            onPress={onRequestReset}
            disabled={isLoading}
          >
            <Text style={styles.resendButtonText}>Resend Code</Text>
          </TouchableOpacity>
        </>
      )}

      {step === 'password' && (
        <>
          <Text style={styles.infoText}>
            Enter your new password below.
          </Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              value={newPassword}
              placeholder="New password..."
              placeholderTextColor="#000"
              secureTextEntry={!showNewPassword}
              onChangeText={setNewPassword}
              editable={!isLoading}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowNewPassword(!showNewPassword)}
            >
              <Ionicons
                name={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                size={24}
                color="#666"
              />
            </TouchableOpacity>
          </View>
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              value={confirmPassword}
              placeholder="Confirm new password..."
              placeholderTextColor="#000"
              secureTextEntry={!showConfirmPassword}
              onChangeText={setConfirmPassword}
              editable={!isLoading}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              <Ionicons
                name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                size={24}
                color="#666"
              />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={onResetPassword}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Resetting...' : 'Reset Password'}
            </Text>
          </TouchableOpacity>
        </>
      )}

      <View style={styles.linkContainer}>
        <TouchableOpacity onPress={() => router.push('/sign-in')}>
          <Text style={styles.linkHighlight}>← Back to Sign In</Text>
        </TouchableOpacity>
      </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 30,
  },
  backButton: {
    marginRight: 15,
    padding: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#32B768',
    flex: 1,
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
    marginTop: 10,
  },
  buttonDisabled: {
    opacity: 0.6,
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
    width: '100%',
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 15,
    width: '100%',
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
  resendButtonText: {
    color: '#32B768',
    fontSize: 14,
    fontWeight: '600',
  },
  linkContainer: {
    marginTop: 20,
  },
  linkHighlight: {
    color: '#32B768',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
