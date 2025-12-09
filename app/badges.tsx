import React, { useEffect, useState, useCallback} from 'react';
import { View, Text, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { fetchBadges } from '../services/api';
import { getUserData } from '../services/auth';
import { styles, colors } from '../styles/styles';
import { useFocusEffect } from '@react-navigation/native';
interface Badge { //interface for typescript
  id: number;
  badge_type: string;
  name: string;
  description: string;
  criteria_km: number;
  earned_by: number[];
}

export default function Badges() {
  const [badges, setBadges] = useState<Badge[]>([]); //states to hold badges, loading status, and user information
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<number | null>(null);

 useFocusEffect( //is called when the the component is selected
     useCallback(() => { //reloads the data
       loadData();
     }, [])
   );

  const loadData = async () => { //gets the user badge data using the backend api.ts file
    try {
      const userData = await getUserData();
      if (userData) {
        setUserId(userData.user_id);
      }
      
      const badgesData = await fetchBadges();
      setBadges(badgesData);
    } catch (error) {
      console.error('Error loading badges:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) { //if we're loading show a loading screen
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return ( //if not, then show the badges page (earned badges are green)
    <ScrollView style={styles.containerPadded}>
      <Text style={styles.title}>Badges</Text>
      
      {badges.map(badge => {
        const isEarned = userId && badge.earned_by.includes(userId);
        
        return (
          <View key={badge.id} style={[localStyles.badgeCard, isEarned ? localStyles.badgeEarned : null]}>
            <View style={localStyles.badgeInfo}>
              <Text style={styles.bodyText}>{badge.name}</Text>
              <Text style={styles.caption}>{badge.description}</Text>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  badgeCard: {
    flexDirection: 'row',
    padding: 16,
    marginBottom: 12,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    alignItems: 'center',
  },
  badgeEarned: {
    backgroundColor: '#E3F2FD',
  },
  badgeInfo: {
    flex: 1,
  },
});