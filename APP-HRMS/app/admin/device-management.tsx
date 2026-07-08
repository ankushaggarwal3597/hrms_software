import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/authContext';
import { API_URL } from '../../constants/Config';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://172.29.65.172:5000';

type DeviceEmployee = {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
  device_registered: boolean;
  device_brand: string | null;
  device_model: string | null;
  device_os: string | null;
  device_registered_at?: string | null;
};

export default function DeviceManagementScreen() {
  const { user, loading: authLoading } = useAuth();

  const [employees, setEmployees] = useState<DeviceEmployee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user) {
      fetchDevices();
    }
  }, [user, authLoading]);

  const fetchDevices = async () => {
    try {
      if (!user) return;

      setLoading(true);

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_URL}/api/device/all`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setEmployees(data.data || []);
      } else {
        Alert.alert('Error', data.message);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load devices');
    } finally {
      setLoading(false);
    }
  };

  const resetDevice = async (employeeId: string) => {
    try {
      if (!user) return;

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_URL}/api/device/reset-device/${employeeId}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        Alert.alert(
          'Success',
          'Device removed successfully'
        );

        fetchDevices();
      } else {
        Alert.alert(
          'Error',
          data.message || 'Failed to remove device'
        );
      }
    } catch (error) {
      console.error(error);

      Alert.alert(
        'Error',
        'Failed to remove device'
      );
    }
  };

  const confirmReset = (employee: DeviceEmployee) => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        `Remove device for ${employee.first_name} ${employee.last_name}?`
      );

      if (confirmed) {
        resetDevice(employee.id);
      }

      return;
    }

    Alert.alert(
      'Remove Device',
      `Remove registered device for ${employee.first_name} ${employee.last_name}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => resetDevice(employee.id),
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: DeviceEmployee }) => (
    <View style={styles.card}>
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>
          {item.first_name} {item.last_name}
        </Text>

        <Text style={styles.role}>
          {item.role.toUpperCase()}
        </Text>

        {item.device_registered ? (
          <>
            <View style={styles.deviceBadge}>
              <Ionicons
                name="phone-portrait"
                size={14}
                color="#059669"
              />
              <Text style={styles.deviceBadgeText}>
                REGISTERED
              </Text>
            </View>

            <Text style={styles.deviceText}>
              Brand: {item.device_brand}
            </Text>

            <Text style={styles.deviceText}>
              Model: {item.device_model}
            </Text>

            <Text style={styles.deviceText}>
              OS: {item.device_os}
            </Text>

            {item.device_registered_at && (
              <Text style={styles.registeredDate}>
                Registered:
                {' '}
                {new Date(
                  item.device_registered_at
                ).toLocaleDateString()}
              </Text>
            )}
          </>
        ) : (
          <View style={styles.notRegisteredBadge}>
            <Ionicons
              name="close-circle"
              size={14}
              color="#DC2626"
            />

            <Text style={styles.notRegisteredText}>
              NO DEVICE REGISTERED
            </Text>
          </View>
        )}
      </View>

      {item.device_registered && (
        <TouchableOpacity
          style={styles.resetBtn}
          onPress={() => confirmReset(item)}
        >
          <Ionicons
            name="trash-outline"
            size={18}
            color="#FFF"
          />

          <Text style={styles.resetText}>
            Remove
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Device Management
      </Text>

      {loading ? (
        <ActivityIndicator size="large" />
      ) : (
        <FlatList
          data={employees}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          refreshing={loading}
          onRefresh={fetchDevices}
          contentContainerStyle={{
            paddingBottom: 20,
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#F5F7FA',
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 20,
    color: '#111827',
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
  },

  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },

  role: {
    color: '#4B2ABB',
    marginTop: 4,
    marginBottom: 10,
    fontWeight: '600',
  },

  deviceText: {
    color: '#374151',
    marginTop: 3,
    fontSize: 13,
  },

  registeredDate: {
    color: '#6B7280',
    marginTop: 8,
    fontSize: 12,
  },

  deviceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 8,
    gap: 5,
  },

  deviceBadgeText: {
    color: '#065F46',
    fontSize: 12,
    fontWeight: '700',
  },

  notRegisteredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 5,
  },

  notRegisteredText: {
    color: '#991B1B',
    fontSize: 12,
    fontWeight: '700',
  },

  resetBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  resetText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
