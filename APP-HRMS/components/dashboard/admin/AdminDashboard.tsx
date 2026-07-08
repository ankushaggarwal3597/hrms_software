import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../../context/authContext';
import { API_URL } from '../../../constants/Config';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://172.29.65.172:5000';
type AdminDashboardProps = {
  isClockedIn: boolean;
  setIsClockedIn: React.Dispatch<React.SetStateAction<boolean>>;
};

export default function AdminDashboard({
  isClockedIn,
  setIsClockedIn,
}: AdminDashboardProps) {

  const { user } = useAuth();

  const [loading, setLoading] =
    useState(false);

  const [stats, setStats] =
    useState({

      totalEmployees: 0,

      totalHRs: 0,

      totalManagers: 0,

      presentToday: 0,

      absentToday: 0,

      pendingLeaves: 0,

      totalDevices: 0,

    });

  const fetchDashboard =
    async () => {

      if (!user) return;

      try {

        setLoading(true);

        const token =
          await user.getIdToken();

        const res = await fetch(
          `${API_URL}/api/admin/dashboard`,
          {
            headers: {
              Authorization:
                `Bearer ${token}`,
            },
          }
        );

        const data =
          await res.json();

        if (res.ok) {
          setStats(data);
        }

      } catch (err) {

        console.log(err);

      } finally {

        setLoading(false);

      }

    };

  useFocusEffect(
    useCallback(() => {
      fetchDashboard();
    }, [])
  );

  if (loading) {
    return (
      <ActivityIndicator
        size="large"
        color="#4B2ABB"
      />
    );
  }

  return (
    <View style={styles.container}>

      <Text style={styles.sectionLabel}>
        ADMIN OVERVIEW
      </Text>

      <View style={styles.statsGrid}>

        <StatCard
          value={stats.totalEmployees}
          label="Employees"
          color="#4B2ABB"
        />

        <StatCard
          value={stats.totalHRs}
          label="HR Staff"
          color="#8B5CF6"
        />

        <StatCard
          value={stats.totalManagers}
          label="Managers"
          color="#F59E0B"
        />

        <StatCard
          value={stats.pendingLeaves}
          label="Pending Leaves"
          color="#EF4444"
        />
      </View>

      <Text style={styles.sectionLabel}>
        ATTENDANCE STATUS
      </Text>

      <View style={styles.row}>

        <MiniCard
          value={stats.presentToday}
          label="Present"
          color="#10B981"
        />

        <MiniCard
          value={stats.absentToday}
          label="Absent"
          color="#EF4444"
        />

      </View>

      <Text style={styles.sectionLabel}>
        ADMIN ACTIONS
      </Text>

      <ActionCard
        title="Employee Management"
        icon="people-outline"
        onPress={() =>
          router.push('/hr/add-employee')
        }
      />

      <ActionCard
        title="Manager Management"
        icon="briefcase-outline"
        onPress={() =>
          router.push('/hr/team-management')
        }
      />

      <ActionCard
        title="Attendance Monitoring"
        icon="calendar-outline"
        onPress={() =>
          router.push('/hr/attendance-logs')
        }
      />

      <ActionCard
        title="Leave Approvals"
        icon="checkmark-done-outline"
        onPress={() =>
          router.push('/hr/leave-approvals')
        }
      />

      <ActionCard
        title="Deactivate Employees"
        icon="trash-outline"
        onPress={() =>
          router.push('/hr/delete-employee')
        }
      />

      <ActionCard
        title="Device Management"
        icon="phone-portrait-outline"
        onPress={() =>
          router.push('/admin/device-management')
        }
      />
    </View>
  );
}
const StatCard = ({
  value,
  label,
  color,
}: any) => (

  <View
    style={[
      styles.statCard,
      {
        borderLeftColor: color,
      },
    ]}
  >
    <Text
      style={[
        styles.statValue,
        { color },
      ]}
    >
      {value}
    </Text>

    <Text style={styles.statLabel}>
      {label}
    </Text>
  </View>
);
const MiniCard = ({
  value,
  label,
  color,
}: any) => (

  <View style={styles.miniCard}>

    <Text
      style={[
        styles.miniValue,
        { color },
      ]}
    >
      {value}
    </Text>

    <Text style={styles.miniLabel}>
      {label}
    </Text>

  </View>
);
const ActionCard = ({
  title,
  icon,
  onPress,
}: any) => (

  <TouchableOpacity
    style={styles.actionCard}
    onPress={onPress}
  >

    <Ionicons
      name={icon}
      size={22}
      color="#4B2ABB"
    />

    <Text style={styles.actionText}>
      {title}
    </Text>

    <Ionicons
      name="chevron-forward"
      size={18}
      color="#9CA3AF"
    />

  </TouchableOpacity>
);
const styles = StyleSheet.create({

  container: {
    padding: 20,
    backgroundColor: '#F5F4FA',
  },

  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
    marginBottom: 12,
    marginTop: 10,
    letterSpacing: 1,
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  statCard: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 4,
  },

  statValue: {
    fontSize: 28,
    fontWeight: '700',
  },

  statLabel: {
    color: '#6B7280',
    marginTop: 4,
  },

  row: {
    flexDirection: 'row',
    gap: 10,
  },

  miniCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
  },

  miniValue: {
    fontSize: 26,
    fontWeight: '700',
  },

  miniLabel: {
    color: '#9CA3AF',
    marginTop: 4,
  },

  actionCard: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  actionText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    fontWeight: '600',
  },

});