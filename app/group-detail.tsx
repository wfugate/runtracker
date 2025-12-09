//app/group-detail.tsx
//Author: William Fugate wfugate@bu.edu
//Description: Detailed view of a specific group and its members
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api, { fetchUsers, addGroupMember } from '../services/api';
import { getUserData } from '../services/auth';
import { styles, colors } from '../styles/styles';
import { calculatePace } from '../services/pace';


interface User { //interfaces for typescript
  id: number;
  username: string;
}

interface Run {
  id: number;
  user: User;
  distance_km: number;
  duration_seconds: number;
  start_time: string;
}

interface Group {
  id: number;
  name: string;
  description: string;
  creator: number;
  is_creator: boolean;
  is_member: boolean;
}

interface Member {
  id: number;
  user: User;
  joined_at: string;
}

export default function GroupDetail() {
  const { id } = useLocalSearchParams();
  const [group, setGroup] = useState<Group | null>(null); //state variables for group data
  const [members, setMembers] = useState<Member[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<number | null>(null);
  const [showAddMember, setShowAddMember] = useState(false); //toggle for add member UI
  const [groupRuns, setGroupRuns] = useState<Run[]>([]);
  const router = useRouter();
  useEffect(() => { //load data on mount
    loadData();
  }, []);

  const loadData = async () => { //fetches group details, members, and all users
    try {
      const userData = await getUserData();
      if (userData) {
        setUserId(userData.user_id);
      }

    const [groupData, membersData, usersData, runsData] = await Promise.all([
      api.get(`/groups/${id}/`),
      api.get(`/groups/${id}/members/`),
      fetchUsers(),
      api.get(`/groups/${id}/runs/`),
    ]);

    setGroup(groupData.data);
    setMembers(membersData.data);
    setAllUsers(usersData);
    setGroupRuns(runsData.data);
    } catch (error) {
      console.error('Error loading group:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddMember = async (userToAdd: User) => { //api call to add a user to the group
    try {
      await addGroupMember(Number(id), userToAdd.id);
      Alert.alert('Success', `${userToAdd.username} added to group`);
      setShowAddMember(false);
      loadData(); //refresh list
    } catch (error) {
      Alert.alert('Error', 'Failed to add member');
    }
  };

  const handleRemoveMember = async (member: Member) => { //logic to remove member
    if (member.user.id === group?.creator) { //validation to protect owner
      Alert.alert('Cannot Remove', 'You cannot remove the group owner');
      return;
    }

    Alert.alert(
      'Remove Member',
      `Remove ${member.user.username} from the group?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/groups/${id}/members/${member.user.id}/remove/`);
              Alert.alert('Success', `${member.user.username} removed`);
              loadData();
            } catch (error) {
              Alert.alert('Error', 'Failed to remove member');
            }
          },
        },
      ]
    );
  };

  const handleDeleteGroup = async () => {
  Alert.alert(
    'Delete Group',
    'Are you sure you want to delete this group? This cannot be undone.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/groups/${id}/`);
            Alert.alert('Success', 'Group deleted');
            router.back();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete group');
          }
        },
      },
    ]
  );
};

  if (loading) { //show loader
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!group) { //show error if group missing
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.bodyText}>Group not found</Text>
      </View>
    );
  }

  const memberIds = members.map(m => m.user.id);
  const availableUsers = allUsers.filter(u => !memberIds.includes(u.id)); //filter out existing members

  return (
    <ScrollView style={styles.containerPadded}>
      <Text style={styles.title}>{group.name}</Text>
      <Text style={styles.caption}>{group.description}</Text>

      {showAddMember && ( //conditional rendering for add member list
        <View style={localStyles.addMemberSection}>
          <Text style={styles.heading}>Select User to Add</Text>
          {availableUsers.map(user => (
            <TouchableOpacity
              key={user.id}
              style={styles.listItem}
              onPress={() => handleAddMember(user)}
            >
              <Text style={styles.bodyText}>{user.username}</Text>
            </TouchableOpacity>
          ))}
          {availableUsers.length === 0 && (
            <Text style={styles.emptyStateText}>All users are already members</Text>
          )}
        </View>
      )}
      {group.is_creator && (
        <>
          <TouchableOpacity 
            style={styles.button}
            onPress={() => setShowAddMember(!showAddMember)}
          >
            <Text style={styles.buttonText}>
              {showAddMember ? 'Cancel' : '+ Add Member'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.buttonDanger}
            onPress={handleDeleteGroup}
          >
            <Text style={styles.buttonText}>Delete Group</Text>
          </TouchableOpacity>
        </>
      )}

      <Text style={styles.heading}>Members ({members.length})</Text>
      {members.map(member => (
        <View key={member.id} style={styles.listItem}>
          <View style={styles.listItemRow}>
            <View style={localStyles.memberInfo}>
              <Text style={styles.bodyText}>{member.user.username}</Text>
              {member.user.id === group.creator && (
                <Text style={localStyles.ownerBadge}>Owner</Text> 
              )}
            </View>
            {group.is_creator && member.user.id !== group.creator && (
              <TouchableOpacity
                style={localStyles.removeButton}
                onPress={() => handleRemoveMember(member)}
              >
                <Text style={localStyles.removeButtonText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      ))}
      <Text style={styles.heading}>Recent Group Runs</Text>
      {groupRuns.length > 0 ? (
        groupRuns.map(run => (
          <View key={run.id} style={styles.listItem}>
            <View style={styles.listItemRow}>
              <View>
                <Text style={styles.bodyText}>{run.user.username}</Text>
                <Text style={styles.caption}>
                  {run.distance_km} km • {calculatePace(run.duration_seconds, run.distance_km)} /km
                </Text>
              </View>
              <Text style={styles.caption}>
                {new Date(run.start_time).toLocaleDateString()}
              </Text>
            </View>
          </View>
        ))
      ) : (
        <Text style={styles.emptyStateText}>No runs yet</Text>
      )}
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({ //component specific styles
  addMemberSection: {
    backgroundColor: colors.backgroundSecondary,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ownerBadge: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: 'bold',
  },
  removeButton: {
    backgroundColor: colors.danger,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  removeButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
});