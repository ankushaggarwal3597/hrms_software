import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';

export default function TabLayout() {

  return (

    <Tabs
      screenOptions={{

        headerShown: false,

        tabBarStyle: {
          position: 'absolute',
          height: 70,
          borderTopWidth: 0,
          backgroundColor: '#FFFFFF',

          elevation: 10,

          shadowColor: '#000',
          shadowOpacity: 0.08,
          shadowRadius: 10,

          paddingBottom: 8,
          paddingTop: 8,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },

        tabBarActiveTintColor: '#6D28D9',
        tabBarInactiveTintColor: '#9CA3AF',
      }}
    >

      {/* DASHBOARD */}
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => (
            <Ionicons name="home" size={24} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color }) => (
            <FontAwesome5 name="tasks" size={22} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="attendance"
        options={{
          title: 'Attendance',
          tabBarIcon: ({ color }) => (
            <Ionicons name="earth" size={24} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => (
            <Ionicons name="person" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="Payroll"
        options={{
          href: null,//this is for hiding the payroll section for time being
          title: 'Payroll',
          tabBarIcon: ({ color }) => (
            <Ionicons
              name="wallet-outline"
              size={24}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}