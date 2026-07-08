import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, SafeAreaView, ScrollView, 
  TouchableOpacity, TextInput, Alert, Modal, ActivityIndicator, FlatList 
} from 'react-native';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Calendar } from 'react-native-calendars'; // Reusing your existing library
import { useAuth } from '../context/authContext';

// 🔴 Ensure this matches your backend URL
//const API_URL = "http://192.168.1.70:5000";
//const API_URL = 'http://10.253.45.172:5000';
//const API_URL = 'http://172.29.65.172:5000';
import { API_URL } from '../constants/Config';
export default function LeaveRequestScreen() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('new'); // 'new' or 'history'
  const [loading, setLoading] = useState(false);

  // Form State
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [selectedType, setSelectedType] = useState<any>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  
  // Modal State
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [showCalendar, setShowCalendar] = useState<'start' | 'end' | null>(null);

  // Data State
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchLeaveTypes();
    fetchHistory();
  }, []);

  // --- API CALLS ---
  const fetchLeaveTypes = async () => {
    try {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/leave/types`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setLeaveTypes(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHistory = async () => {
    try {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/leave/my-requests`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setHistory(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async () => {
    if (!selectedType || !startDate || !endDate || !reason) {
      Alert.alert("Missing Fields", "Please fill all details.");
      return;
    }

    setLoading(true);
    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_URL}/api/leave/request`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          leaveTypeId: selectedType.id,
          startDate,
          endDate,
          reason
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        Alert.alert("Success", "Leave request submitted!");
        setActiveTab('history');
        fetchHistory(); // Refresh list
        // Reset form
        setStartDate('');
        setEndDate('');
        setReason('');
        setSelectedType(null);
      } else {
        Alert.alert("Error", data.message || "Submission failed");
      }
    } catch (error) {
      Alert.alert("Error", "Network request failed");
    } finally {
      setLoading(false);
    }
  };

  // --- RENDER HELPERS ---
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return '#28A745';
      case 'rejected': return '#DC3545';
      default: return '#FFC107'; // pending
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{padding: 5}}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Leave Management</Text>
        <View style={{width: 24}} /> 
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'new' && styles.activeTab]} 
          onPress={() => setActiveTab('new')}
        >
          <Text style={[styles.tabText, activeTab === 'new' && styles.activeTabText]}>New Request</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'history' && styles.activeTab]} 
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>My History</Text>
        </TouchableOpacity>
      </View>

      {/* --- FORM SECTION --- */}
      {activeTab === 'new' && (
        <ScrollView contentContainerStyle={styles.formContent}>
          
          {/* Leave Type Selector */}
          <Text style={styles.label}>Leave Type</Text>
          <TouchableOpacity style={styles.inputBox} onPress={() => setShowTypeModal(true)}>
            <Text style={{color: selectedType ? '#000' : '#888'}}>
              {selectedType ? selectedType.name : "Select Leave Type"}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>

          {/* Date Pickers */}
          <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
            <View style={{width: '48%'}}>
              <Text style={styles.label}>Start Date</Text>
              <TouchableOpacity style={styles.inputBox} onPress={() => setShowCalendar('start')}>
                <Text>{startDate || "YYYY-MM-DD"}</Text>
                <Ionicons name="calendar-outline" size={18} color="#666" />
              </TouchableOpacity>
            </View>
            <View style={{width: '48%'}}>
              <Text style={styles.label}>End Date</Text>
              <TouchableOpacity style={styles.inputBox} onPress={() => setShowCalendar('end')}>
                <Text>{endDate || "YYYY-MM-DD"}</Text>
                <Ionicons name="calendar-outline" size={18} color="#666" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Reason */}
          <Text style={styles.label}>Reason</Text>
          <TextInput 
            style={[styles.inputBox, { height: 100, textAlignVertical: 'top' }]} 
            placeholder="Why do you need leave?"
            multiline
            value={reason}
            onChangeText={setReason}
          />

          {/* Submit Button */}
          <TouchableOpacity 
            style={styles.submitButton} 
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Submit Request</Text>}
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* --- HISTORY SECTION --- */}
      {activeTab === 'history' && (
        <FlatList
          data={history}
          keyExtractor={(item: any) => item.id.toString()}
          contentContainerStyle={{padding: 20}}
          renderItem={({item}) => (
            <View style={styles.historyCard}>
              <View style={styles.historyHeader}>
                <Text style={styles.historyType}>{item.LeaveType?.name || "Leave"}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.finalStatus) }]}>
                  <Text style={styles.statusText}>{item.finalStatus.toUpperCase()}</Text>
                </View>
              </View>
              <Text style={styles.dateRange}>{item.startDate}  ➔  {item.endDate}</Text>
              <Text style={styles.reasonText} numberOfLines={2}>{item.reason}</Text>
            </View>
          )}
          ListEmptyComponent={<Text style={{textAlign: 'center', marginTop: 50, color: '#888'}}>No leave history found.</Text>}
        />
      )}

      {/* --- MODALS --- */}
      
      {/* Leave Type Modal */}
      <Modal visible={showTypeModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Leave Type</Text>
            {leaveTypes.map((type: any) => (
              <TouchableOpacity 
                key={type.id} 
                style={styles.modalItem}
                onPress={() => { setSelectedType(type); setShowTypeModal(false); }}
              >
                <Text style={styles.modalItemText}>{type.name}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.closeButton} onPress={() => setShowTypeModal(false)}>
              <Text style={{color: 'red'}}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Calendar Modal */}
      <Modal visible={!!showCalendar} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.calendarModal}>
            <Calendar
              onDayPress={(day: any) => {
                if (showCalendar === 'start') setStartDate(day.dateString);
                else setEndDate(day.dateString);
                setShowCalendar(null);
              }}
              markedDates={{
                [startDate]: {selected: true, color: '#6A0DAD'},
                [endDate]: {selected: true, color: '#6A0DAD'}
              }}
            />
            <TouchableOpacity style={styles.closeButton} onPress={() => setShowCalendar(null)}>
              <Text>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 50, backgroundColor: '#fff' },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  
  tabContainer: { flexDirection: 'row', padding: 15, backgroundColor: '#fff' },
  tab: { flex: 1, padding: 10, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: '#6A0DAD' },
  tabText: { fontSize: 16, color: '#888' },
  activeTabText: { color: '#6A0DAD', fontWeight: 'bold' },

  formContent: { padding: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#555', marginBottom: 8, marginTop: 15 },
  inputBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', padding: 15, borderRadius: 10, borderWidth: 1, borderColor: '#ddd' },
  submitButton: { backgroundColor: '#6A0DAD', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 30 },
  submitText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  historyCard: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 15, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  historyType: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  dateRange: { fontSize: 14, color: '#666', marginBottom: 5 },
  reasonText: { fontSize: 13, color: '#888', fontStyle: 'italic' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { width: '80%', backgroundColor: '#fff', borderRadius: 15, padding: 20 },
  calendarModal: { width: '90%', backgroundColor: '#fff', borderRadius: 15, padding: 10 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  modalItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  modalItemText: { fontSize: 16 },
  closeButton: { marginTop: 15, alignItems: 'center', padding: 10 },
});