//app/(tabs)/layout.tsx
//Author: William Fugate wfugate@bu.edu
//Description: Layout file for Runtracker App
import { Tabs } from 'expo-router';
import React from 'react';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#007AFF',
        headerShown: true,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
        }}
      />
      <Tabs.Screen
        name="record"
        options={{
          title: 'Record Run',
        }}
      />
    </Tabs>
  );
}