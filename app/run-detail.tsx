//app/run-detail.tsx
//Author: William Fugate wfugate@bu.edu
//Description: Detailed view of a run including map and stats
import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import MapView, { Polyline, Marker } from 'react-native-maps';
import api from '../services/api';
import { calculatePace, formatDuration } from '../services/pace';
import { styles, colors } from '../styles/styles';

interface Run { //typescript interface matching backend model
  id: number;
  distance_km: number;
  duration_seconds: number;
  start_time: string;
  center_lat: number;
  center_lon: number;
  route_data: Array<{
    latitude: number;
    longitude: number;
    timestamp: string;
  }>;
}

export default function RunDetail() {
  const { id } = useLocalSearchParams();
  const [run, setRun] = useState<Run | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRun();
  }, []);

  const loadRun = async () => { //fetch specific run data
    try {
      const response = await api.get(`/runs/${id}/`);
      setRun(response.data);
    } catch (error) {
      console.error('Error loading run:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!run) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.bodyText}>Run not found</Text>
      </View>
    );
  }

  const coordinates = run.route_data.map(point => ({ //map route data to map coordinates
    latitude: point.latitude,
    longitude: point.longitude,
  }));

  return (
    <View style={styles.container}>
      <MapView
        style={localStyles.map}
        initialRegion={{ //center map on run location
          latitude: run.center_lat,
          longitude: run.center_lon,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
      >
        <Polyline
          coordinates={coordinates}
          strokeColor={colors.primary}
          strokeWidth={4}
        />
        {coordinates.length > 0 && ( //add start and end markers
          <>
            <Marker coordinate={coordinates[0]} title="Start" pinColor="green" />
            <Marker coordinate={coordinates[coordinates.length - 1]} title="End" pinColor="red" />
          </>
        )}
      </MapView>
      
      <View style={localStyles.infoBar}>
        <Text style={styles.heading}>Run Details</Text>
        <View style={localStyles.infoRow}>
          <Text style={styles.caption}>Distance</Text>
          <Text style={styles.bodyText}>{run.distance_km} km</Text>
        </View>
        <View style={localStyles.infoRow}>
          <Text style={styles.caption}>Duration</Text>
          <Text style={styles.bodyText}>{formatDuration(run.duration_seconds)}</Text>
        </View>
        <View style={localStyles.infoRow}>
          <Text style={styles.caption}>Pace</Text>
          <Text style={styles.bodyText}>{calculatePace(run.duration_seconds, run.distance_km)} /km</Text>
        </View>
        <View style={localStyles.infoRow}>
          <Text style={styles.caption}>Date</Text>
          <Text style={styles.bodyText}>{new Date(run.start_time).toLocaleDateString()}</Text>
        </View>
      </View>
    </View>
  );
}

const localStyles = StyleSheet.create({ //component specific styles
  map: {
    flex: 1,
  },
  infoBar: {
    padding: 20,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
});