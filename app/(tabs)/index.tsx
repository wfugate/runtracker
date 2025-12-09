//app/(tabs)/index.tsx
//Author: William Fugate wfugate@bu.edu
//Description: Dashboard for RunTracker app
import React, { useEffect, useState, useCallback } from 'react';
import { Text, View, ActivityIndicator, TouchableOpacity, Alert, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { fetchRuns, fetchBadges, fetchGroups } from '../../services/api';
import { logout, getUserData } from '../../services/auth';
import { calculatePace } from '../../services/pace';
import { styles, colors } from '../../styles/styles';

interface User { //define interfaces for typescript
  id: number;
  username: string;
}

interface Run {
  id: number;
  user: User;
  distance_km: number;
  duration_seconds: number;
  start_time: string;
  center_lat: number;
  center_lon: number;
  route_data: any[];
}

interface Badge {
  id: number;
  badge_type: string;
  name: string;
  description: string;
  criteria_km: number;
  earned_by: number[];
}

interface Group {
  id: number;
  name: string;
  description: string;
  created_at: string;
  creator: number;
  is_member: boolean;
}

export default function Index() {
  const [runs, setRuns] = useState<Run[]>([]); //context variables to hold runs, badges, groups, username, userID
  const [badges, setBadges] = useState<Badge[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);//context variables to hold error state and loading state
  const [error, setError] = useState<string | null>(null); 
  const [username, setUsername] = useState('');
  const [userId, setUserId] = useState<number | null>(null);
  const router = useRouter();

  useFocusEffect( //is called when the dashboard is selected
    useCallback(() => { //reloads the data
      loadData();
    }, [])
  );

  const loadData = async () => { //function to load the data
    try {
      setLoading(true);
      
      const userData = await getUserData(); //get user data
      if (userData) { //if we have a user set the fields
        setUsername(userData.username);
        setUserId(userData.user_id);
      }
      
      const [runsData, badgesData, groupsData] = await Promise.all([ //get the run/badge/groups information
        fetchRuns(),
        fetchBadges(),
        fetchGroups(),
      ]);
      
      setRuns(runsData); //set all information in context variables for use
      setBadges(badgesData);
      setGroups(groupsData);
      setError(null);
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => { //handles logging out
    Alert.alert(
      'Logout',
      'Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          onPress: async () => {
            await logout(); //logs the user out
            router.replace('/login' as any); //reroute to login page
          },
        },
      ]
    );
  };

  const totalDistance = runs.reduce((sum, run) => sum + run.distance_km, 0); //uses the reduce function to sum up the total distance
  const totalDuration = runs.reduce((sum, run) => sum + run.duration_seconds, 0); //uses the reduce function to sum up the total duration
  const earnedBadges = badges.filter(badge => userId && badge.earned_by.includes(userId)); //get earned badges
  const myGroups = groups.filter(group => group.is_member);

  if (loading) { //if we're loading show a loading screen
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error) { //if we have an error show an error screen
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.bodyText}>{error}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.scrollContainer}>
      <View style={styles.header}>
        <View>
          <Text style={styles.caption}>Welcome back,</Text> 
          <Text style={styles.heading}>{username}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={localStyles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={localStyles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{runs.length}</Text>
          <Text style={styles.statLabel}>Runs</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalDistance.toFixed(2)}</Text>
          <Text style={styles.statLabel}>KM</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{Math.floor(totalDuration / 60)}</Text>
          <Text style={styles.statLabel}>Minutes</Text>
        </View>
      </View>

      <TouchableOpacity onPress={() => router.push('/badges' as any)}>
        <View style={styles.section}>
          <Text style={styles.heading}>Badges</Text>
          <Text style={styles.caption}>
            {earnedBadges.length > 0 ? `${earnedBadges.length} earned - Tap to view all` : 'No badges yet'}
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/groups' as any)}>
        <View style={styles.section}>
          <Text style={styles.heading}>Groups</Text>
          <Text style={styles.caption}>
            {myGroups.length > 0 ? `${myGroups.length} joined - Tap to view all` : 'Not in any groups yet'}
          </Text>
        </View>
      </TouchableOpacity>

      <View style={styles.section}>
        <Text style={styles.heading}>Recent Runs</Text>
        {runs.length > 0 ? (
          runs.slice(0, 5).map(run => (
            <TouchableOpacity 
              key={run.id} 
              onPress={() => router.push(`/run-detail?id=${run.id}` as any)}
            >
              <View style={styles.listItem}>
                <View style={styles.listItemRow}>
                  <Text style={styles.bodyText}>{run.distance_km} km</Text>
                  <Text style={styles.caption}>{calculatePace(run.duration_seconds, run.distance_km)} /km</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No runs yet</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  logoutText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
  },
});