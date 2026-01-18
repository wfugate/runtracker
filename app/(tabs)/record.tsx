import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import api from '../../services/api';
import { getUserData } from '../../services/auth';
import { styles, colors } from '../../styles/styles';
import { saveRunProgress, getRunProgress, clearRunProgress, saveUnsyncedRun, getUnsyncedRuns, removeUnsyncedRun } from '../../services/storage';

interface RoutePoint { //interface for points along a route
  latitude: number;
  longitude: number;
  timestamp: string;
}

export default function Record() {
  const [isRecording, setIsRecording] = useState(false); //tracking states to know if we are recording a run or not
  const [distance, setDistance] = useState(0); //states to hold info, distance duration etc
  const [duration, setDuration] = useState(0);
  const [hasPermission, setHasPermission] = useState(false); //permission checking and storing
  
  const routePoints = useRef<RoutePoint[]>([]); //state to hold route points
  const startTime = useRef<number>(0); //state to hold the start time of the run
  const timerInterval = useRef<any>(null);
  const locationSubscription = useRef<Location.LocationSubscription | null>(null); //represents the connection to gps
  const distanceRef = useRef(0);


  const requestPermissions = useCallback(async () => { //requests permission
    const { status } = await Location.requestForegroundPermissionsAsync();
    setHasPermission(status === 'granted');
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Location permission is required to track runs');
    }
  }, []);

  const syncRuns = useCallback(async () => {
    const unsyncedRuns = await getUnsyncedRuns();
    if (unsyncedRuns.length === 0) return;

    let syncedCount = 0;
    for (const run of unsyncedRuns) {
      try {
        await api.post('/runs/', {
          user_id: run.user_id,
          distance_km: run.distance_km,
          duration_seconds: run.duration_seconds,
          center_lat: run.center_lat,
          center_lon: run.center_lon,
          route_data: run.route_data,
        });
        await removeUnsyncedRun(run.timestamp);
        syncedCount++;
      } catch (error) {
        console.error('Failed to sync run:', error);
      }
    }

    if (syncedCount > 0) {
      Alert.alert('Sync Complete', `${syncedCount} offline run(s) uploaded successfully.`);
    }
  }, []);

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; //radius of earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180; //math to calculate points and distance
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const handleLocationUpdate = useCallback((location: Location.LocationObject) => {
    const newPoint: RoutePoint = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      timestamp: new Date().toISOString(),
    };

    if (routePoints.current.length > 0) {
      const lastPoint = routePoints.current[routePoints.current.length - 1];
      const newDistance = calculateDistance(lastPoint.latitude, lastPoint.longitude, newPoint.latitude, newPoint.longitude);
      setDistance(prev => prev + newDistance);
      distanceRef.current += newDistance;
    }

    routePoints.current.push(newPoint);

    saveRunProgress({
      routePoints: routePoints.current,
      distance: distanceRef.current,
      startTime: startTime.current
    });
  }, []);

  const startRecording = async () => { //starts recording
    if (!hasPermission) {
      Alert.alert('No Permission', 'Please grant location permission');
      return;
    }

    routePoints.current = [];  //initialize the routepoints state to be empty
    setDistance(0); //initialize other fields and set isRecording to true
    distanceRef.current = 0;
    setDuration(0);
    startTime.current = Date.now();
    setIsRecording(true);

    timerInterval.current = setInterval(() => { //start timer
      setDuration(Math.floor((Date.now() - startTime.current) / 1000));
    }, 1000);

    locationSubscription.current = await Location.watchPositionAsync( //starts watching position updates
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 10,
      },
      handleLocationUpdate
    );

    Alert.alert('Recording Started', 'GPS tracking is now active');
  };

  const stopRecording = async () => { //stops gps listener and saves run data
    if (locationSubscription.current) {
      locationSubscription.current.remove(); //stop gps tracking
      locationSubscription.current = null;
    }
    if (timerInterval.current) { //stop the timer
      clearInterval(timerInterval.current);
      timerInterval.current = null;
    }

    setIsRecording(false);

    if (routePoints.current.length < 2) { //validate incase we dont have enough data
      Alert.alert('Insufficient Data', 'Not enough location data to save run');
      clearRunProgress();
      routePoints.current = [];
      setDistance(0);
      distanceRef.current = 0;
      setDuration(0);
      return;
    }

    const avgLat = routePoints.current.reduce((sum, p) => sum + p.latitude, 0) / routePoints.current.length; //calculate the center point for map preview
    const avgLon = routePoints.current.reduce((sum, p) => sum + p.longitude, 0) / routePoints.current.length;

    try {
      const userData = await getUserData();
      
      await api.post('/runs/', { //send the run data to backend
        user_id: userData?.user_id,
        distance_km: parseFloat(distanceRef.current.toFixed(2)),
        duration_seconds: duration,
        center_lat: avgLat,
        center_lon: avgLon,
        route_data: routePoints.current,
      });

      Alert.alert('Success', `Run saved! ${distance.toFixed(2)} km`);
      
      clearRunProgress();
      routePoints.current = []; //reset local states
      setDistance(0);
      distanceRef.current = 0;
      setDuration(0);
    } catch (error) {
      console.error('Error saving run:', error);

      const userData = await getUserData();
      if (userData) {
        await saveUnsyncedRun({
          user_id: userData.user_id,
          distance_km: parseFloat(distanceRef.current.toFixed(2)),
          duration_seconds: duration,
          center_lat: avgLat,
          center_lon: avgLon,
          route_data: routePoints.current,
          timestamp: Date.now()
        });
        Alert.alert('Saved Locally', 'Run saved locally. It will be uploaded when online.');
        clearRunProgress();
      } else {
        Alert.alert('Error', 'Failed to save run locally (User data not found)');
      }

      routePoints.current = [];
      setDistance(0);
      distanceRef.current = 0;
      setDuration(0);
    }
  };

  useEffect(() => { //runs on component mount
    requestPermissions(); //makes sure we have permissions
    syncRuns();

    const restoreProgress = async () => {
      const savedProgress = await getRunProgress();
      if (savedProgress && savedProgress.routePoints.length > 0) {
        routePoints.current = savedProgress.routePoints;
        startTime.current = savedProgress.startTime;
        distanceRef.current = savedProgress.distance;
        setDistance(savedProgress.distance);

        setIsRecording(true);

        timerInterval.current = setInterval(() => {
          setDuration(Math.floor((Date.now() - startTime.current) / 1000));
        }, 1000);

        locationSubscription.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000,
            distanceInterval: 10,
          },
          handleLocationUpdate
        );
        Alert.alert('Resumed', 'Run recording resumed from local storage.');
      }
    };
    restoreProgress();

    return () => { //cleanup if component unmounts
      if (locationSubscription.current) {
        locationSubscription.current.remove();
      }
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }
    };
  }, [requestPermissions, syncRuns, handleLocationUpdate]);

  if (!hasPermission) { //if we dont have permission we need it
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.bodyText}>Location permission required</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermissions}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.centerContainer}>
      <Text style={styles.title}>Record a Run</Text>
      
      <View style={localStyles.statsContainer}>
        <View style={localStyles.statBlock}>
          <Text style={localStyles.statValue}>{distance.toFixed(2)}</Text>
          <Text style={styles.statLabel}>Kilometers</Text>
        </View>
        
        <View style={localStyles.statBlock}>
          <Text style={localStyles.statValue}>
            {Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, '0')}
          </Text>
          <Text style={styles.statLabel}>Time</Text>
        </View>
        
        <View style={localStyles.statBlock}>
          <Text style={localStyles.statValue}>{routePoints.current.length}</Text>
          <Text style={styles.statLabel}>GPS Points</Text>
        </View>
      </View>

      <TouchableOpacity 
        style={[localStyles.recordButton, isRecording && localStyles.recordButtonStop]}
        onPress={isRecording ? stopRecording : startRecording}
      >
        <Text style={localStyles.recordButtonText}>
          {isRecording ? 'Stop & Save' : 'Start Recording'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const localStyles = StyleSheet.create({
  statsContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  statBlock: {
    alignItems: 'center',
    marginBottom: 32,
  },
  statValue: {
    fontSize: 48,
    fontWeight: 'bold',
    color: colors.primary,
  },
  recordButton: {
    backgroundColor: colors.success,
    paddingHorizontal: 50,
    paddingVertical: 25,
    borderRadius: 50,
  },
  recordButtonStop: {
    backgroundColor: colors.danger,
  },
  recordButtonText: {
    color: colors.white,
    fontSize: 20,
    fontWeight: 'bold',
  },
});