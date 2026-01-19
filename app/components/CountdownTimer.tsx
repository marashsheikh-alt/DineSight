import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Timestamp, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebaseConfig';

interface CountdownTimerProps {
  acceptedAt: Timestamp;
  preparationTime: number;
  onProcessed: () => void;
}

const CountdownTimer: React.FC<CountdownTimerProps> = ({ acceptedAt, preparationTime, onProcessed }) => {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    const startTime = acceptedAt.toDate().getTime();
    const dueTime = startTime + preparationTime * 60 * 1000;

    // Initialize
    const updateTime = () => {
      const now = Date.now();
      const diff = dueTime - now;
      setTimeLeft(diff);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, [acceptedAt, preparationTime]);

  const formatTime = (ms: number) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  if (timeLeft > 0) {
    return (
      <Text style={styles.timerText}>Time left: {formatTime(timeLeft)}</Text>
    );
  }

  return (
    <TouchableOpacity style={styles.processButton} onPress={onProcessed}>
      <Text style={styles.processButtonText}>Mark as Processed</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  timerText: {
    fontSize: 14,
    color: '#333',
    marginTop: 8,
  },
  processButton: {
    marginTop: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#10B981',
    borderRadius: 8,
    alignItems: 'center',
  },
  processButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default CountdownTimer; 