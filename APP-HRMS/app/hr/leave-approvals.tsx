import React, { useState, useCallback } from 'react';
import { 
  StyleSheet, Text, View, TouchableOpacity, FlatList, 
  Alert, ActivityIndicator, SafeAreaView, RefreshControl 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/authContext';
import { API_URL } from '../../constants/Config';
// 🔴 YOUR BACKEND IP
//const API_URL = "http://192.168.1.70:5000"; 
//const API_URL = 'http://10.253.45.172:5000';
//const API_URL = 'http://172.29.65.172:5000';
export default function LeaveApprovalsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // --- Fetch Requests ---
  const fetchPendingRequests = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_URL}/api/leave/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) setRequests(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => { fetchPendingRequests(); }, [user])
  );

  // --- Handle Approve/Reject ---
  const handleAction = async (id: number, status: 'approved' | 'rejected') => {
    setActionLoading(id.toString());
    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_URL}/api/leave/approve/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ approvalStatus: status })
      });
      
      if (response.ok) {
        Alert.alert("Success", `Request ${status}`);
        fetchPendingRequests(); // Refresh list
      } else {
        const data = await response.json();
        Alert.alert("Error", data.message);
      }
    } catch (error) {
      Alert.alert("Error", "Network request failed");
    } finally {
      setActionLoading(null);
    }
  };

  const renderItem = ({ item }: any) => (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.name}>{item.Employee?.first_name} {item.Employee?.last_name}</Text>
        <View style={styles.badge}><Text style={styles.badgeText}>{item.LeaveType?.name}</Text></View>
      </View>
      <Text style={styles.dates}>{item.startDate}  ➔  {item.endDate}</Text>
      <Text style={styles.reason}>"{item.reason}"</Text>
      
      <View style={styles.btnRow}>
        <TouchableOpacity style={[styles.btn, { backgroundColor: '#FFCDD2' }]} onPress={() => handleAction(item.id, 'rejected')}>
           <Text style={[styles.btnText, { color: '#C62828' }]}>Reject</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, { backgroundColor: '#C8E6C9' }]} onPress={() => handleAction(item.id, 'approved')}>
           {actionLoading === item.id.toString() ? <ActivityIndicator size="small" color="#2E7D32"/> : <Text style={[styles.btnText, { color: '#2E7D32' }]}>Approve</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Ionicons name="arrow-back" size={24} color="#333" /></TouchableOpacity>
        <Text style={styles.title}>Pending Approvals</Text>
        <View style={{width: 24}} />
      </View>
      
      <FlatList
        data={requests}
        keyExtractor={(item: any) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchPendingRequests} />}
        ListEmptyComponent={<Text style={styles.empty}>No pending requests.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#fff', paddingTop: 50 },
  title: { fontSize: 18, fontWeight: 'bold' },
  card: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 15, shadowColor: '#000', shadowOpacity: 0.05, elevation: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  name: { fontSize: 16, fontWeight: 'bold' },
  badge: { backgroundColor: '#EDE7F6', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 12, color: '#6A0DAD', fontWeight: 'bold' },
  dates: { color: '#555', marginBottom: 5, fontSize: 13 },
  reason: { fontStyle: 'italic', color: '#777', marginBottom: 15 },
  btnRow: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, padding: 10, borderRadius: 8, alignItems: 'center' },
  btnText: { fontWeight: 'bold' },
  empty: { textAlign: 'center', marginTop: 50, color: '#888' },
});