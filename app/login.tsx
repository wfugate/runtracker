//app/login.tsx
//Author: William Fugate wfugate@bu.edu
//Description: Authentication screen for login and registration
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity , Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { login, register } from '../services/auth';
import { styles, colors } from '../styles/styles';
import { StyleSheet } from 'react-native';

export default function LoginScreen() {
  const [username, setUsername] = useState(''); //state for form inputs
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [isRegistering, setIsRegistering] = useState(false); //toggle between login and register
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async () => { //authenticates user
    if (!username || !password) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }

    try {
      setLoading(true);
      await login(username, password);
      router.replace('/(tabs)'); //redirect to dashboard
    } catch (error) {
      Alert.alert('Error', 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => { //creates new account
    if (!username || !password) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }

    try {
      setLoading(true);
      await register(username, password, email);
      router.replace('/(tabs)');
    } catch (error) {
      Alert.alert('Error', 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={localStyles.smallerContainer}>
      <Text style={styles.title}>RunTracker</Text>
      
      <TextInput
        style={styles.input}
        placeholder="Username"
        placeholderTextColor="#999"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
      />
      
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#999"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      
      {isRegistering && (
        <TextInput
          style={styles.input}
          placeholder="Email (optional)"
          placeholderTextColor="#999"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
      )}
      
      <TouchableOpacity
        style={styles.button}
        onPress={isRegistering ? handleRegister : handleLogin}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Loading...' : (isRegistering ? 'Register' : 'Login')}
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity onPress={() => setIsRegistering(!isRegistering)}>
        <Text style={localStyles.switchText}>
          {isRegistering ? 'Already have an account? Login' : "Don't have an account? Register"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const localStyles = StyleSheet.create({ //component specific styles
  welcomeText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  switchText: {
    textAlign: 'center',
    color: colors.primary,
    fontSize: 16,
  },
  smallerContainer:{
    width: '80%',
    justifyContent: 'center',
    textAlign: 'center',
    margin: 'auto',
  }
});