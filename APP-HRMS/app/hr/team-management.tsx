import React, { useState, useCallback } from 'react';
import {
  StyleSheet, Text, View, SafeAreaView, FlatList,
  TouchableOpacity, Modal, Alert, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/authContext';
import { API_URL } from '../../constants/Config';
//const API_URL = "http://192.168.1.70:5000";
//const API_URL = 'http://10.253.45.172:5000';
//const API_URL = 'http://172.29.65.172:5000';
export default function TeamManagementScreen() {
  const { user } = useAuth();
  type Employee = {
    id: string;
    first_name: string;
    last_name: string;
    role: string;
    manager_id?: string | null;
    manager?: {
    id: string;
    first_name: string;
    last_name: string;
  } | null;
  };

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [managers, setManagers] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal State
  const [selectedEmp, setSelectedEmp] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [assignLoading, setAssignLoading] = useState(false);

  // --- 1. Fetch Data ---
  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      // Fetch All Employees
      const res = await fetch(`${API_URL}/api/employees/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      console.log("API Response:", JSON.stringify(data.data[0]));
      if (res.ok) {
        setEmployees(data.data);
        // Filter out people who are Managers/HR to populate the dropdown list
        const mgrs = data.data.filter((e: any) => e.role === 'manager' || e.role === 'hr');
        setManagers(mgrs);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { fetchData(); }, [user]));

  // --- 2. Assign Manager Logic ---
  const handleAssign = async (managerId: string) => {
    if (!selectedEmp) return;
    setAssignLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/employees/assign-manager/${selectedEmp.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ managerId })
      });

      const data = await res.json();
      if (res.ok) {
        Alert.alert("Success", "Manager assigned successfully.");
        setModalVisible(false);
        await fetchData();
      } else {
        Alert.alert("Error", data.message);
      }
    } catch (e) {
      Alert.alert("Error", "Network request failed");
    } finally {
      setAssignLoading(false);
    }
  };

  const openAssignModal = (employee: any) => {
    setSelectedEmp(employee);
    setModalVisible(true);
  };

  const renderEmployee = ({ item }: any) => {
    // Check if they have a manager (backend usually returns manager_id or Manager object)
    // Assuming backend returns `manager_id` or null
    const hasManager = !!item.manager;
    const managerName = hasManager
      ? `${item.manager.first_name} ${item.manager.last_name}`
      : "Unassigned";
    return (
      <View style={styles.card}>
        <View style={styles.cardInfo}>
          <Text style={styles.name}>{item.first_name} {item.last_name}</Text>
          <Text style={styles.role}>{item.role.toUpperCase()}</Text>
          <View style={[styles.badge, hasManager ? styles.bgGreen : styles.bgRed]}>
            <Ionicons name={hasManager ? "people" : "alert-circle"} size={12} color={hasManager ? "#155724" : "#721c24"} />
            <Text style={[styles.badgeText, { color: hasManager ? "#155724" : "#721c24" }]}>
              Manager: {managerName}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={styles.editBtn} onPress={() => openAssignModal(item)}>
          <Ionicons name="create-outline" size={20} color="#007AFF" />
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#333" /></TouchableOpacity>
        <Text style={styles.headerTitle}>Team Management</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={employees}
        keyExtractor={(item: any) => item.id.toString()}
        renderItem={renderEmployee}
        contentContainerStyle={{ padding: 20 }}
        refreshing={loading}
        onRefresh={fetchData}
      />

      {/* --- MANAGER SELECTION MODAL --- */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Assign Manager to {selectedEmp?.first_name}</Text>
            <Text style={styles.subTitle}>Select a manager from the list below:</Text>

            <FlatList
              data={managers}
              keyExtractor={(item: any) => item.id.toString()}
              style={{ maxHeight: 300, width: '100%' }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.managerItem}
                  onPress={() => handleAssign(item.id)}
                  disabled={assignLoading}
                >
                  <View style={styles.avatar}><Text style={{ color: '#fff', fontWeight: 'bold' }}>{item.first_name[0]}</Text></View>
                  <Text style={styles.managerName}>{item.first_name} {item.last_name}</Text>
                  {assignLoading && <ActivityIndicator size="small" color="#007AFF" />}
                </TouchableOpacity>
              )}
            />

            <TouchableOpacity style={styles.closeBtn} onPress={() => setModalVisible(false)}>
              <Text style={{ color: 'red' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, paddingTop: 50, backgroundColor: '#fff' },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  card: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 10, elevation: 2 },
  cardInfo: { flex: 1 },
  name: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  role: { fontSize: 12, color: '#888', marginBottom: 5 },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginTop: 4, gap: 4 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  bgGreen: { backgroundColor: '#D4EDDA' },
  bgRed: { backgroundColor: '#F8D7DA' },
  editBtn: { padding: 10, backgroundColor: '#E3F2FD', borderRadius: 8 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '85%', backgroundColor: '#fff', borderRadius: 20, padding: 20, alignItems: 'center', elevation: 5 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  subTitle: { fontSize: 14, color: '#666', marginBottom: 20 },
  managerItem: { flexDirection: 'row', alignItems: 'center', width: '100%', padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  managerName: { fontSize: 16, marginLeft: 15 },
  avatar: { width: 35, height: 35, borderRadius: 17.5, backgroundColor: '#6A0DAD', justifyContent: 'center', alignItems: 'center' },
  closeBtn: { marginTop: 20, padding: 10 }
});