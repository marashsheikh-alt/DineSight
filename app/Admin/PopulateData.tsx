/**
 * Admin Screen to Populate Firestore with Sample Data
 * 
 * This screen allows you to populate Firestore with sample restaurants, menus, and posts.
 * Use this once to set up your database with test data.
 */

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { populateFirestore } from '../../scripts/populateFirestore';
import AdminNavBar from '../components/AdminNavBar';

export default function PopulateDataScreen() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>('');

  const handlePopulate = async () => {
    Alert.alert(
      'Populate Firestore',
      'This will add sample restaurants, menus, and posts to your Firestore database. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Populate',
          onPress: async () => {
            setLoading(true);
            setStatus('Starting population...');
            
            try {
              await populateFirestore();
              setStatus('✅ Successfully populated Firestore!');
              Alert.alert('Success', 'Sample data has been added to Firestore!');
            } catch (error) {
              console.error('Error populating:', error);
              setStatus('❌ Error: ' + (error as Error).message);
              Alert.alert('Error', 'Failed to populate data. Check console for details.');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <AdminNavBar />
      
      <View style={styles.content}>
        <Text style={styles.title}>Populate Firestore Data</Text>
        <Text style={styles.description}>
          This will add sample data to your Firestore database:
        </Text>
        
        <View style={styles.list}>
          <Text style={styles.listItem}>• 5 Sample Restaurants</Text>
          <Text style={styles.listItem}>• Menus with Categories & Items</Text>
          <Text style={styles.listItem}>• Sample Posts</Text>
        </View>

        {status ? (
          <View style={styles.statusContainer}>
            <Text style={styles.statusText}>{status}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handlePopulate}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Populate Firestore</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.warning}>
          ⚠️ Note: This will create new documents. Existing data will not be overwritten.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 100,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#32B768',
    marginBottom: 10,
  },
  description: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  list: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  listItem: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
  },
  statusContainer: {
    backgroundColor: '#e8f5e9',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  statusText: {
    fontSize: 14,
    color: '#2e7d32',
  },
  button: {
    backgroundColor: '#32B768',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  warning: {
    fontSize: 12,
    color: '#ff9800',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
