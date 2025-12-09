//app/groups.tsx
//Author: William Fugate wfugate@bu.edu
//Description: Screen to list joined groups and create new ones
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, TextInput, Alert, StyleSheet } from 'react-native';
import { fetchGroups } from '../services/api';
import { useRouter } from 'expo-router';
import api from '../services/api';
import { styles, colors } from '../styles/styles';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

interface Group { //typescript interface
  id: number;
  name: string;
  description: string;
  created_at: string;
  creator: number;
  is_member: boolean;
}

export default function Groups() {
  const [groups, setGroups] = useState<Group[]>([]); //state for groups list
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false); //toggle for create form
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const router = useRouter();

  useFocusEffect( //reload groups on focus
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => { //fetch groups from api
    try {
      const groupsData = await fetchGroups();
      setGroups(groupsData);
    } catch (error) {
      console.error('Error loading groups:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async () => { //validates input and posts new group
    if (!newGroupName.trim()) {
      Alert.alert('Error', 'Please enter a group name');
      return;
    }

    try {
      await api.post('/groups/', {
        name: newGroupName,
        description: newGroupDescription,
      });
      
      Alert.alert('Success', 'Group created!');
      setNewGroupName(''); //reset form
      setNewGroupDescription('');
      setShowCreateForm(false);
      loadData(); //refresh list
    } catch (error) {
      Alert.alert('Error', 'Failed to create group');
      console.error('Error creating group:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.containerPadded}>
      <Text style={styles.title}>Groups</Text>
      
      <TouchableOpacity 
        style={styles.button}
        onPress={() => setShowCreateForm(!showCreateForm)}
      >
        <Text style={styles.buttonText}>
          {showCreateForm ? 'Cancel' : '+ Create New Group'}
        </Text>
      </TouchableOpacity>

      {showCreateForm && ( //render create form
        <View style={localStyles.createForm}>
          <TextInput
            style={styles.input}
            placeholder="Group Name"
            value={newGroupName}
            onChangeText={setNewGroupName}
          />
          <TextInput
            style={[styles.input, localStyles.textArea]}
            placeholder="Description"
            value={newGroupDescription}
            onChangeText={setNewGroupDescription}
            multiline
            numberOfLines={3}
          />
          <TouchableOpacity 
            style={styles.buttonSuccess}
            onPress={handleCreateGroup}
          >
            <Text style={styles.buttonText}>Create Group</Text>
          </TouchableOpacity>
        </View>
      )}
      
      {groups.map(group => ( //map through groups
        <TouchableOpacity 
          key={group.id} 
          onPress={() => router.push(`/group-detail?id=${group.id}` as any)}
        >
          <View style={[styles.card, group.is_member ? localStyles.groupMember : null]}>
            <Text style={styles.bodyText}>{group.name}</Text>
            <Text style={styles.caption}>{group.description}</Text>
            {group.is_member && (
              <View style={localStyles.memberBadge}>
                <Text style={localStyles.memberBadgeText}>Member</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      ))}
      
      {groups.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No groups yet</Text>
        </View>
      )}
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({ //component specific styles
  createForm: {
    backgroundColor: colors.backgroundSecondary,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  groupMember: {
    backgroundColor: '#E8F5E9',
  },
  memberBadge: {
    marginTop: 8,
  },
  memberBadgeText: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
  },
});