import React, { useState, useCallback } from 'react';
import {
  StyleSheet, Text, View, SafeAreaView, ScrollView,
  TouchableOpacity, ActivityIndicator, Alert, Modal,
  TextInput
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { useAuth } from '../../context/authContext';
import { useFocusEffect } from 'expo-router';
import { API_URL } from '../../constants/Config';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://10.253.45.172:5000';
//const API_URL = 'http://172.29.65.172:5000';
// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
type CalendarMeta = {
  title: string;
  type: 'attendance' | 'leave';
};

type MarkedDates = {
  [date: string]: {
    customStyles: {
      container: object;
      text: object;
    };
    meta: CalendarMeta;
  };
};

type DashboardStats = {

  lateDays: number;

  leaveLeft: number;

  presentDays: number;

  halfDays: number;

  attendanceRate: number;

  totalLateMinutes: number;

};


// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
const todayStr = () => new Date().toISOString().split('T')[0];



// ─────────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────────
const StatCard = ({
  value, label, color, bg, icon,
}: {
  value: number; label: string; color: string; bg: string; icon: string;
}) => (
  <View style={[statStyles.card, { borderTopColor: color }]}>
    <View style={[statStyles.iconWrap, { backgroundColor: bg }]}>
      <Ionicons name={icon as any} size={16} color={color} />
    </View>
    <Text style={[statStyles.value, { color }]}>{value}</Text>
    <Text style={statStyles.label}>{label}</Text>
  </View>
);

const statStyles = StyleSheet.create({
  card: {
    flex: 1, backgroundColor: '#FFFFFF', borderRadius: 16,
    padding: 14, alignItems: 'center', borderTopWidth: 3,
    elevation: 2, shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 6,
  },
  iconWrap: {
    width: 32, height: 32, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center', marginBottom: 8,
  },
  value: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5, lineHeight: 26 },
  label: { fontSize: 9, color: '#9CA3AF', fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 3 },
});

// ─────────────────────────────────────────────
// LEGEND ROW
// ─────────────────────────────────────────────
const LegendItem = ({ color, label }: { color: string; label: string }) => (
  <View style={legStyles.item}>
    <View style={[legStyles.dot, { backgroundColor: color }]} />
    <Text style={legStyles.text}>{label}</Text>
  </View>
);

const legStyles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { fontSize: 11, color: '#6B7280', fontWeight: '600' },
});

// ─────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────
export default function AttendanceScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [punchLoading, setPunchLoading] = useState(false);
  const [calendarItems, setCalendarItems] = useState<MarkedDates>({});
  const [todayStatus, setTodayStatus] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [stats, setStats] =
    useState<DashboardStats>({

      lateDays: 0,

      leaveLeft: 0,

      presentDays: 0,

      halfDays: 0,

      attendanceRate: 0,

      totalLateMinutes: 0

    });

  const [attendanceLogs, setAttendanceLogs] =
    useState<any[]>([]);
  const [showCorrectionModal,
    setShowCorrectionModal] =
    useState(false);

  const [requestedClockIn,
    setRequestedClockIn] =
    useState('');

  const [requestedClockOut,
    setRequestedClockOut] =
    useState('');

  const [reason,
    setReason] =
    useState('');
  // ── fetch ──


  // ── process ──
  const processEvents = (events: any[]): MarkedDates => {
    const marked: MarkedDates = {};
    const today = todayStr();
    let currentStatus = null;

    events.forEach((evt) => {
      let curr = new Date(evt.start);
      const last = new Date(evt.end);
      while (curr <= last) {
        const key = curr.toISOString().split('T')[0];
        marked[key] = {
          customStyles: {
            container: {
              backgroundColor: evt.color,
              borderRadius: 8,
            },
            text: { color: '#fff', fontWeight: '700' },
          },
          meta: { title: evt.title, type: evt.type },
        };
        if (key === today && evt.type === 'attendance') {
          if (evt.title.toLowerCase().includes('present')) currentStatus = 'present';
        }
        curr.setDate(curr.getDate() + 1);
      }
    });

    setCalendarItems(marked);
    setTodayStatus(currentStatus);
    return marked;
  };
  const fetchDashboardStats =
    async () => {

      if (!user) return;

      try {
        const token =
          await user.getIdToken();

        const res = await fetch(
          `${API_URL}/api/attendance/dashboard-stats`,
          {

            headers: {

              Authorization:
                `Bearer ${token}`

            }

          }
        );

        const data =
          await res.json();

        if (res.ok) {

          setStats(data);

        }

      } catch (error) {

        console.error(
          'Dashboard Stats Error:',
          error
        );

      }

    };
  const getStatusMeta =
    (status: string) => {

      switch (status) {
        case 'present':

          return {
            color: '#10B981',
            title: 'Present',
          };

        case 'half-day':

          return {
            color: '#F59E0B',
            title: 'Half Day',
          };

        case 'absent':

          return {
            color: '#EF4444',
            title: 'Absent',
          };

        case 'on-leave':

          return {
            color: '#8B5CF6',
            title: 'On Leave',
          };

        case 'holiday':

          return {
            color: '#EC4899',
            title: 'Holiday',
          };

        case 'work-from-home':

          return {
            color: '#3B82F6',
            title: 'WFH',
          };

        default:

          return {
            color: '#9CA3AF',
            title: status,
          };

      }

    };
  const processAttendanceLogs =
    (logs: any[]) => {

      const marked: MarkedDates = {};

      const today =
        todayStr();

      let currentStatus = null;

      logs.forEach((log) => {

        const meta =
          getStatusMeta(
            log.status
          );

        marked[log.date] = {

          customStyles: {

            container: {

              backgroundColor:
                meta.color,

              borderRadius: 8,

            },

            text: {

              color: '#fff',

              fontWeight: '700',

            },

          },

          meta: {

            title: meta.title,

            type: 'attendance',

          },

        };

        if (
          log.date === today
        ) {

          currentStatus =
            log.status;

          if (
            log.clock_in &&
            !log.clock_out
          ) {

            currentStatus =
              'working';

          }

        }

      });

      setCalendarItems(
        marked
      );

      setTodayStatus(
        currentStatus
      );

    };
  const fetchAttendanceLogs =
    async () => {

      if (!user) return;

      setLoading(true);

      try {

        const token =
          await user.getIdToken();

        const res = await fetch(
          `${API_URL}/api/attendance/logs/my`,
          {

            headers: {

              Authorization:
                `Bearer ${token}`

            }

          }
        );

        const json =
          await res.json();

        if (res.ok) {

          setAttendanceLogs(
            json.logs
          );

          processAttendanceLogs(
            json.logs
          );

        }

      } catch (error) {

        console.error(
          'Attendance Logs Error:',
          error
        );

      } finally {

        setLoading(false);

      }

    };



  useFocusEffect(useCallback(() => {
    fetchDashboardStats();

    fetchAttendanceLogs();
  }, [user]));

  // ── punch ──
  const handlePunch = async (type: 'in' | 'out') => {
    setPunchLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location access is required to punch in/out.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      const token = await user.getIdToken();
      const endpoint = type === 'in'
        ? '/api/attendance/clock-in/geofenced'
        : '/api/attendance/clock-out/geofenced';

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          currentLat: loc.coords.latitude,
          currentLng: loc.coords.longitude,
        }),
      });
      const data = await res.json();
      Alert.alert(res.ok ? 'Success' : 'Error', data.message);
      if (res.ok) fetchDashboardStats()
      fetchAttendanceLogs();
    } catch {
      Alert.alert('Error', 'Network request failed.');
    } finally {
      setPunchLoading(false);
    }
  };

  const selectedMeta = selectedDate ? calendarItems[selectedDate]?.meta : null;
  const selectedAttendance =
    attendanceLogs.find(
      item =>
        item.date === selectedDate
    );
  const attendancePct =
    stats.attendanceRate || 0;
  const submitCorrection =
    async () => {

      try {

        if (
          !requestedClockIn ||
          !requestedClockOut ||
          !reason
        ) {

          Alert.alert(
            'Error',
            'Fill all fields'
          );

          return;
        }

        const token =
          await user.getIdToken();

        const res =
          await fetch(
            `${API_URL}/api/attendance/correction-request`,
            {

              method: 'POST',

              headers: {
                'Content-Type':
                  'application/json',

                Authorization:
                  `Bearer ${token}`
              },

              body: JSON.stringify({

                attendanceId:
                  selectedAttendance?.id,

                requestedClockIn,

                requestedClockOut,

                reason

              })

            }
          );

        const data =
          await res.json();

        Alert.alert(
          res.ok
            ? 'Success'
            : 'Error',
          data.message
        );

        if (res.ok) {

          setShowCorrectionModal(
            false
          );

          setReason('');

          setRequestedClockIn('');

          setRequestedClockOut('');

        }

      }
      catch (error) {

        Alert.alert(
          'Error',
          'Unable to submit'
        );

      }

    };
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 130 }}>

        {/* ── PAGE HEADER ── */}
        <LinearGradient
          colors={['#1A0F3C', '#2D1B69', '#4B2ABB']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pageHeader}
        >
          <View style={styles.headerBlob} />
          <Text style={styles.headerSub}>OVERVIEW</Text>
          <Text style={styles.headerTitle}>Attendance</Text>

          {/* ── TODAY STATUS CARD (inside header) ── */}
          <View style={styles.todayCard}>
            <View style={styles.todayLeft}>
              <View style={[
                styles.todayStatusDot,
                { backgroundColor: todayStatus ? '#34D399' : '#F59E0B' },
              ]} />
              <View>
                <Text style={styles.todayLabel}>Today's Status</Text>
                <Text style={styles.todayValue}>
                  {
                    todayStatus === 'working'
                      ? 'Currently Working'
                      : todayStatus
                        ? todayStatus
                          .replace('-', ' ')
                          .toUpperCase()
                        : 'Not Clocked In'
                  }

                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                styles.punchBtn,
                { backgroundColor: todayStatus ? '#EF4444' : '#059669' },
              ]}
              onPress={() => handlePunch(todayStatus ? 'out' : 'in')}
              disabled={punchLoading}
              activeOpacity={0.85}
            >
              {punchLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons
                    name={todayStatus ? 'log-out-outline' : 'log-in-outline'}
                    size={15}
                    color="#fff"
                  />
                  <Text style={styles.punchBtnText}>
                    {todayStatus ? 'Clock Out' : 'Clock In'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* ── MONTH STATS ── */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>THIS MONTH</Text>
          <View style={styles.statsRow}>
            <StatCard value={stats.presentDays} label="PresentDays" color="#10B981" bg="#D1FAE5" icon="checkmark-circle-outline" />
            <StatCard value={stats.leaveLeft} label="LeaveLeft" color="#F59E0B" bg="#FEF3C7" icon="calendar-outline" />
            <StatCard value={stats.halfDays} label="HalfDays" color="#EF4444" bg="#FEE2E2" icon="close-circle-outline" />
          </View>

          {/* attendance rate bar */}
          <View style={styles.rateCard}>
            <View style={styles.rateHeader}>
              <Text style={styles.rateTitle}>Attendance Rate</Text>
              <Text style={styles.rateValue}>{attendancePct}%</Text>
            </View>
            <View style={styles.rateTrack}>
              <View style={[
                styles.rateFill,
                {
                  width: `${attendancePct}%` as any,
                  backgroundColor: attendancePct >= 75 ? '#10B981' : attendancePct >= 50 ? '#F59E0B' : '#EF4444',
                },
              ]} />
            </View>
            <Text style={styles.rateSub}>{stats.presentDays} of {stats.total} working days</Text>
          </View>
        </View>

        {/* ── CALENDAR ── */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>CALENDAR</Text>
          <View style={styles.calendarCard}>
            {loading ? (
              <View style={styles.calendarLoader}>
                <ActivityIndicator size="large" color="#4B2ABB" />
                <Text style={styles.calendarLoaderText}>Loading calendar...</Text>
              </View>
            ) : (
              <Calendar
                markingType="custom"
                markedDates={{
                  ...calendarItems,
                  ...(selectedDate && !calendarItems[selectedDate]
                    ? {
                      [selectedDate]: {
                        customStyles: {
                          container: { backgroundColor: '#EDE9FE', borderRadius: 8 },
                          text: { color: '#4B2ABB', fontWeight: '700' },
                        },
                        meta: { title: '', type: 'attendance' },
                      },
                    }
                    : {}),
                }}
                onDayPress={(day: any) =>
                  setSelectedDate(
                    selectedDate === day.dateString ? null : day.dateString
                  )
                }
                theme={{
                  backgroundColor: 'transparent',
                  calendarBackground: 'transparent',
                  todayTextColor: '#4B2ABB',
                  todayBackgroundColor: '#EDE9FE',
                  arrowColor: '#4B2ABB',
                  textMonthFontWeight: '800',
                  textMonthFontSize: 16,
                  textDayFontWeight: '600',
                  textDayFontSize: 13,
                  textDayHeaderFontWeight: '700',
                  textDayHeaderFontSize: 11,
                  monthTextColor: '#1A0F3C',
                  dayTextColor: '#374151',
                  textDisabledColor: '#D1D5DB',
                  dotColor: '#4B2ABB',
                  selectedDayBackgroundColor: '#4B2ABB',
                  selectedDayTextColor: '#FFFFFF',
                }}
              />
            )}
          </View>

          {/* selected day detail */}
          {selectedDate && (
            <View style={styles.selectedDayCard}>
              <View style={styles.selectedDayIcon}>
                <Ionicons
                  name={
                    selectedMeta?.type === 'leave'
                      ? 'calendar'
                      : selectedMeta?.type === 'attendance'
                        ? 'checkmark-circle'
                        : 'remove-circle-outline'
                  }
                  size={20}
                  color={
                    selectedMeta?.type === 'leave'
                      ? '#F59E0B'
                      : selectedMeta?.type === 'attendance'
                        ? '#10B981'
                        : '#9CA3AF'
                  }
                />
              </View>
              <View>
                <Text style={styles.selectedDayDate}>{selectedDate}</Text>
                <Text style={styles.selectedDayStatus}>
                  {selectedMeta?.title ?? 'No record'}
                </Text>
              </View>
            </View>
          )}
          {
            selectedAttendance &&
            selectedDate !== todayStr() && (

              <TouchableOpacity
                style={{
                  backgroundColor: '#4B2ABB',
                  padding: 14,
                  borderRadius: 14,
                  marginBottom: 12,
                  alignItems: 'center'
                }}
                onPress={() =>
                  setShowCorrectionModal(true)
                }
              >

                <Text
                  style={{
                    color: '#fff',
                    fontWeight: '700'
                  }}
                >
                  Request Attendance Correction
                </Text>

              </TouchableOpacity>

            )
          }

          {/* legend */}
          <View style={styles.legendRow}>
            <LegendItem color="#10B981" label="Present" />
            <LegendItem color="#EF4444" label="Leave" />
            <LegendItem color="#F59E0B" label="Holiday" />
            <LegendItem color="#4B2ABB" label="Selected" />
          </View>
        </View>

      </ScrollView>
      <Modal
        visible={showCorrectionModal}
        animationType="slide"
        transparent
      >

        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            backgroundColor: 'rgba(0,0,0,0.5)'
          }}
        >

          <View
            style={{
              backgroundColor: '#fff',
              margin: 20,
              padding: 20,
              borderRadius: 20
            }}
          >

            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                marginBottom: 15
              }}
            >
              Attendance Correction
            </Text>

            <TextInput
              placeholder="Clock In (09:00)"
              value={requestedClockIn}
              onChangeText={setRequestedClockIn}
              style={{
                borderWidth: 1,
                borderColor: '#ddd',
                borderRadius: 10,
                padding: 12,
                marginBottom: 10
              }}
            />

            <TextInput
              placeholder="Clock Out (18:00)"
              value={requestedClockOut}
              onChangeText={setRequestedClockOut}
              style={{
                borderWidth: 1,
                borderColor: '#ddd',
                borderRadius: 10,
                padding: 12,
                marginBottom: 10
              }}
            />

            <TextInput
              placeholder="Reason"
              multiline
              numberOfLines={4}
              value={reason}
              onChangeText={setReason}
              style={{
                borderWidth: 1,
                borderColor: '#ddd',
                borderRadius: 10,
                padding: 12,
                height: 100
              }}
            />

            <TouchableOpacity
              onPress={submitCorrection}
              style={{
                backgroundColor: '#4B2ABB',
                padding: 14,
                borderRadius: 10,
                marginTop: 15
              }}
            >
              <Text
                style={{
                  color: '#fff',
                  textAlign: 'center',
                  fontWeight: '700'
                }}
              >
                Submit Request
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                setShowCorrectionModal(false)
              }
              style={{
                padding: 12,
                marginTop: 10
              }}
            >
              <Text
                style={{
                  textAlign: 'center',
                  color: '#EF4444'
                }}
              >
                Cancel
              </Text>
            </TouchableOpacity>

          </View>

        </View>

      </Modal>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F4FA' },

  // Header
  pageHeader: {
    paddingTop: 52, paddingBottom: 24, paddingHorizontal: 20,
    overflow: 'hidden',
  },
  headerBlob: {
    position: 'absolute', top: -50, right: -50,
    width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  headerSub: {
    fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.5)',
    letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4,
  },
  headerTitle: {
    fontSize: 26, fontWeight: '800', color: '#FFFFFF',
    letterSpacing: -0.5, marginBottom: 20,
  },

  // Today card (inside header)
  todayCard: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 20, padding: 16,
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  todayLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  todayStatusDot: { width: 10, height: 10, borderRadius: 5 },
  todayLabel: {
    fontSize: 10, color: 'rgba(255,255,255,0.55)',
    fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3,
  },
  todayValue: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  punchBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12,
  },
  punchBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  // Section
  section: { paddingHorizontal: 20, marginTop: 20 },
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: '#9CA3AF',
    letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 12,
  },

  // Stats
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },

  // Attendance rate
  rateCard: {
    backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18,
    elevation: 2, shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 8,
  },
  rateHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  rateTitle: { fontSize: 13, fontWeight: '700', color: '#1A0F3C' },
  rateValue: { fontSize: 20, fontWeight: '800', color: '#1A0F3C', letterSpacing: -0.5 },
  rateTrack: {
    height: 8, backgroundColor: '#F3F4F6', borderRadius: 10,
    overflow: 'hidden', marginBottom: 8,
  },
  rateFill: { height: '100%', borderRadius: 10 },
  rateSub: { fontSize: 11, color: '#9CA3AF', fontWeight: '600' },

  // Calendar card
  calendarCard: {
    backgroundColor: '#FFFFFF', borderRadius: 24, padding: 12,
    marginBottom: 12,
    elevation: 3, shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 10,
  },
  calendarLoader: {
    paddingVertical: 40, alignItems: 'center', gap: 12,
  },
  calendarLoaderText: { fontSize: 13, color: '#9CA3AF', fontWeight: '500' },

  // Selected day detail
  selectedDayCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14,
    marginBottom: 12, borderWidth: 1, borderColor: '#EDE9FE',
    elevation: 1, shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4,
  },
  selectedDayIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: '#F5F3FF', justifyContent: 'center', alignItems: 'center',
  },
  selectedDayDate: { fontSize: 12, color: '#9CA3AF', fontWeight: '600', marginBottom: 2 },
  selectedDayStatus: { fontSize: 14, fontWeight: '700', color: '#1A0F3C' },

  // Legend
  legendRow: {
    flexDirection: 'row', justifyContent: 'center',
    gap: 18, flexWrap: 'wrap',
  },
});