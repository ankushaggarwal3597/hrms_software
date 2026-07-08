import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { auth } from '../../firebase.config';
import { useAuth } from '../../context/authContext';

// dashboards
import EmployeeDashboard from '../../components/dashboard/EmployeeDashboard';
import HRDashboard from '../../components/dashboard/HRDashboard';
import ManagerDashboard from '../../components/dashboard/ManagerDashboard';
import AdminDashboard from '../../components/dashboard/admin/AdminDashboard';

// ---------------- HEADER ----------------

const DashboardHeader = ({
  dbUser,
  userRole,
  onSignOut,
  isClockedIn,
}: any) => {
  const { photoUri } = useAuth(); // ✅ pull photo directly from context

  const displayName = dbUser?.first_name
    ? `${dbUser.first_name} ${dbUser.last_name}`
    : 'User';

  const displayId = dbUser?.id
    ? dbUser.id.slice(0, 6).toUpperCase()
    : 'N/A';

  const displayRole = userRole ? userRole.toUpperCase() : 'EMPLOYEE';

  // Unique pravatar per user as fallback (no more shared "employee" image)
  const avatarUri = photoUri
    ?? `https://i.pravatar.cc/300?u=${dbUser?.id ?? 'default'}`;

  return (
    <LinearGradient
      colors={['#1A0F3C', '#2D1B69', '#4B2ABB']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.header}
    >
      <View style={styles.decCircle1} />
      <View style={styles.decCircle2} />

      <View style={styles.headerTopRow}>
        <View style={styles.userInfo}>
          <Image source={{ uri: avatarUri }} style={styles.avatar} />
          <View>
            <Text style={styles.welcomeText}>Welcome back </Text>
            <Text style={styles.userName}>{displayName}</Text>
            <Text style={styles.userMeta}>ID: {displayId}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={onSignOut}>
          <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.chipsRow}>
        <View style={[styles.chip, styles.chipRole]}>
          <Ionicons name="id-card-outline" size={11} color="#A78BFA" style={{ marginRight: 4 }} />
          <Text style={styles.chipRoleText}>{displayRole}</Text>
        </View>
        <View
          style={[
            styles.chip,
            {
              backgroundColor: isClockedIn
                ? 'rgba(52,211,153,0.12)'
                : 'rgba(239,68,68,0.12)',

              borderColor: isClockedIn
                ? 'rgba(52,211,153,0.25)'
                : 'rgba(239,68,68,0.25)',

              borderWidth: 1,
            },
          ]}
        >
          <View
            style={[
              styles.chipDot,
              {
                backgroundColor: isClockedIn
                  ? '#34D399'
                  : '#EF4444',
              },
            ]}
          />

          <Text
            style={[
              styles.chipStatusText,
              {
                color: isClockedIn
                  ? '#34D399'
                  : '#EF4444',
              },
            ]}
          >
            {isClockedIn ? 'On Duty' : 'Off Duty'}
          </Text>
        </View>
      </View>
    </LinearGradient>
  );
};
// ---------------- MAIN SCREEN ----------------

export default function DashboardScreen() {
  const { userRole, dbUser, user, loading } = useAuth();
  const [isClockedIn, setIsClockedIn] = useState(false);
  const handleSignOut = async () => {
    try {
      await auth.signOut();
      router.replace('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#4B2ABB" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  const renderDashboardContent = () => {

  if (!userRole) {
    return (
      <EmployeeDashboard
        user={user}
        isClockedIn={isClockedIn}
        setIsClockedIn={setIsClockedIn}
      />
    );
  }

  switch (userRole) {

    case 'admin':
      return (
        <AdminDashboard
          isClockedIn={isClockedIn}
          setIsClockedIn={setIsClockedIn}
        />
      );

    case 'hr':
      return (
        <HRDashboard
          isClockedIn={isClockedIn}
          setIsClockedIn={setIsClockedIn}
        />
      );

    case 'manager':
      return (
        <ManagerDashboard
          isClockedIn={isClockedIn}
          setIsClockedIn={setIsClockedIn}
        />
      );

    case 'employee':
    default:
      return (
        <EmployeeDashboard
          user={user}
          isClockedIn={isClockedIn}
          setIsClockedIn={setIsClockedIn}
        />
      );
  }
};

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#1A0F3C" />
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        <DashboardHeader
          dbUser={dbUser}
          userRole={userRole}
          onSignOut={handleSignOut}
          isClockedIn={isClockedIn}
        />
        <View style={styles.dashboardContainer}>
          {renderDashboardContent()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ---------------- STYLES ----------------

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F4FA',
  },
  container: {
    flex: 1,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F4FA',
  },
  loadingText: {
    marginTop: 12,
    color: '#6B7280',
    fontSize: 15,
    fontWeight: '500',
  },

  // Header
  header: {
    paddingHorizontal: 22,
    paddingTop: 56,
    paddingBottom: 28,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
  },
  decCircle1: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  decCircle2: {
    position: 'absolute',
    bottom: -30,
    left: -20,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(124,95,255,0.15)',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    marginRight: 14,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  welcomeText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  userMeta: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  logoutButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },

  // Chips
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 30,
  },
  chipRole: {
    backgroundColor: 'rgba(167,139,250,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.25)',
  },
  chipRoleText: {
    color: '#A78BFA',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  chipStatus: {
    backgroundColor: 'rgba(52,211,153,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.25)',
  },
  chipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
    marginRight: 6,
  },
  chipStatusText: {
    color: '#34D399',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  dashboardContainer: {
    paddingTop: 20,
  },
});