/**
 * Admin Screen to Import Firestore Data from JSON Files
 * 
 * This screen allows you to import data from JSON files into Firestore.
 */

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { importFirestoreData } from '../../scripts/importFirestoreData';
import AdminNavBar from '../components/AdminNavBar';

export default function ImportDataScreen() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string>('');

  const handleImport = async () => {
    Alert.alert(
      'Import Firestore Data',
      'This will import data from JSON files in firestore-data/ folder to your Firestore database. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Import',
          onPress: async () => {
            setLoading(true);
            setStatus('Starting import...');
            
            try {
              await importFirestoreData();
              setStatus('✅ Successfully imported all data!');
              Alert.alert('Success', 'All data has been imported to Firestore!');
            } catch (error) {
              console.error('Error importing:', error);
              setStatus('❌ Error: ' + (error as Error).message);
              Alert.alert('Error', 'Failed to import data. Check console for details.');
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
      
      <ScrollView style={styles.content}>
        <Text style={styles.title}>Import Firestore Data</Text>
        <Text style={styles.description}>
          Import data from JSON files in the firestore-data/ folder:
        </Text>
        
        <View style={styles.list}>
          <Text style={styles.listItem}>• Restaurants</Text>
          <Text style={styles.listItem}>• Customers (as restaurants if applicable)</Text>
          <Text style={styles.listItem}>• Users</Text>
          <Text style={styles.listItem}>• Menus (menu documents only)</Text>
          <Text style={styles.listItem}>• Posts</Text>
          <Text style={styles.listItem}>• Custom Requests</Text>
        </View>

        {status ? (
          <View style={styles.statusContainer}>
            <Text style={styles.statusText}>{status}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleImport}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Import Firestore Data</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.warning}>
          ⚠️ Note: This will create new documents. Existing data with the same IDs will be overwritten.
        </Text>
        
        <Text style={styles.note}>
          📝 Note: Menu categories and items are not included in the JSON files. 
          You'll need to add those separately or use the Populate Sample Data feature.
        </Text>
      </ScrollView>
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
    marginBottom: 10,
  },
  note: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
