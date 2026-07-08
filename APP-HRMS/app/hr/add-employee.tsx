import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/authContext';
import { API_URL } from '../../constants/Config';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://10.253.45.172:5000';
//const API_URL = 'http://172.29.65.172:5000';
const ROLES = ['employee', 'manager', 'hr'];

export default function AddEmployeeScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'employee',
    department: '',
    designation: '',
    branchId: '',
  });

  const update = (key: string, value: string) =>
    setFormData((prev) => ({ ...prev, [key]: value }));

  const handleCreateUser = async () => {
    if (
  !formData.firstName ||
  !formData.lastName ||
  !formData.email ||
  !formData.password ||
  !formData.branchId
) {
  Alert.alert(
    'Error',
    'Please fill in all required fields.'
  );
  return;
}

    setLoading(true);
    try {
      const token = await user?.getIdToken();

      const response = await fetch(`${API_URL}/api/auth/create-profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          first_name: formData.firstName,
          last_name: formData.lastName,
          email: formData.email,
          password: formData.password,
          role: formData.role,
          department: formData.department,
          job_title: formData.designation,
          branchId: Number(formData.branchId),
        }),
      });

      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(`Server Error: ${responseText.slice(0, 50)}...`);
      }

      if (!response.ok) throw new Error(data.message || 'Failed to create employee');

      Alert.alert('Success', 'Employee created successfully!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      console.error('Creation Error:', error);
      Alert.alert('Creation Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* HEADER */}
      <LinearGradient
        colors={['#1A0F3C', '#4B2ABB']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerEyebrow}>HUMAN RESOURCES</Text>
          <Text style={styles.headerTitle}>New Employee</Text>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.formContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        {/* ── PERSONAL INFORMATION ── */}
        <SectionHeader icon="person-outline" title="Personal Information" />

        <View style={styles.row}>
          <View style={[styles.inputGroup, { marginRight: 8 }]}>
            <Text style={styles.label}>First Name <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              placeholder="John"
              placeholderTextColor="#B0A8D0"
              value={formData.firstName}
              onChangeText={(t) => update('firstName', t)}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Last Name <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              placeholder="Doe"
              placeholderTextColor="#B0A8D0"
              value={formData.lastName}
              onChangeText={(t) => update('lastName', t)}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email Address <Text style={styles.required}>*</Text></Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="mail-outline" size={16} color="#9CA3AF" style={styles.inputIcon} />
            <TextInput
              style={styles.inputInner}
              placeholder="employee@company.com"
              placeholderTextColor="#B0A8D0"
              keyboardType="email-address"
              autoCapitalize="none"
              value={formData.email}
              onChangeText={(t) => update('email', t)}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Temporary Password <Text style={styles.required}>*</Text></Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="lock-closed-outline" size={16} color="#9CA3AF" style={styles.inputIcon} />
            <TextInput
              style={styles.inputInner}
              placeholder="Secret@123"
              placeholderTextColor="#B0A8D0"
              secureTextEntry
              value={formData.password}
              onChangeText={(t) => update('password', t)}
            />
          </View>
        </View>

        {/* ── JOB DETAILS ── */}
        <SectionHeader icon="briefcase-outline" title="Job Details" />

        {/* ROLE SELECTOR */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Role</Text>
          <View style={styles.roleRow}>
            {ROLES.map((r) => {
              const active = formData.role === r;
              return (
                <TouchableOpacity
                  key={r}
                  activeOpacity={0.8}
                  onPress={() => update('role', r)}
                  style={[styles.roleChip, active && styles.roleChipActive]}
                >
                  <Ionicons
                    name={
                      r === 'employee' ? 'person-outline'
                      : r === 'manager' ? 'people-outline'
                      : 'shield-checkmark-outline'
                    }
                    size={14}
                    color={active ? '#FFFFFF' : '#6B7280'}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.roleChipText, active && styles.roleChipTextActive]}>
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Department</Text>
          <View style={styles.inputWithIcon}>
            <Ionicons name="business-outline" size={16} color="#9CA3AF" style={styles.inputIcon} />
            <TextInput
              style={styles.inputInner}
              placeholder="e.g. IT, Sales, Marketing"
              placeholderTextColor="#B0A8D0"
              value={formData.department}
              onChangeText={(t) => update('department', t)}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
  <Text style={styles.label}>Branch ID</Text>

  <View style={styles.inputWithIcon}>
    <Ionicons
      name="location-outline"
      size={16}
      color="#9CA3AF"
      style={styles.inputIcon}
    />

    <TextInput
      style={styles.inputInner}
      placeholder="1 = Noida, 2 = Delhi"
      placeholderTextColor="#B0A8D0"
      keyboardType="numeric"
      value={formData.branchId}
      onChangeText={(t) => update('branchId', t)}
    />
  </View>
</View>

        {/* SUBMIT */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleCreateUser}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="person-add-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.submitButtonText}>Create Employee Profile</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ──────────────────────────────────────
// SECTION HEADER
// ──────────────────────────────────────

function SectionHeader({ icon, title }: { icon: string; title: string }) {
  return (
    <View style={sectionStyles.wrap}>
      <View style={sectionStyles.iconWrap}>
        <Ionicons name={icon as any} size={14} color="#4B2ABB" />
      </View>
      <Text style={sectionStyles.title}>{title}</Text>
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 24,
    marginBottom: 14,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A0F3C',
    letterSpacing: 0.2,
  },
});

// ──────────────────────────────────────
// STYLES
// ──────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0EEF8',
  },

  // ── Header ──
  header: {
    paddingTop: 56,
    paddingBottom: 24,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  backButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    gap: 2,
  },

  headerEyebrow: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },

  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // ── Form ──
  formContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },

  row: {
    flexDirection: 'row',
  },

  inputGroup: {
    flex: 1,
    marginBottom: 12,
  },

  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
    marginBottom: 6,
    letterSpacing: 0.1,
  },

  required: {
    color: '#EF4444',
  },

  // plain input (used for half-width first/last name)
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(75,42,187,0.12)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },

  // input with leading icon
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(75,42,187,0.12)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  inputIcon: {
    marginRight: 10,
  },

  inputInner: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
    padding: 0,
  },

  // ── Role chips ──
  roleRow: {
    flexDirection: 'row',
    gap: 8,
  },

  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#F5F4FA',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },

  roleChipActive: {
    backgroundColor: '#4B2ABB',
    borderColor: '#4B2ABB',
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 4,
  },

  roleChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },

  roleChipTextActive: {
    color: '#FFFFFF',
  },

  // ── Submit ──
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4B2ABB',
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 28,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 6,
  },

  submitButtonDisabled: {
    opacity: 0.7,
  },

  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});