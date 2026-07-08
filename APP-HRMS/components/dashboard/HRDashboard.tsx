import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Alert,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { Ionicons, FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/authContext';
import * as Location from 'expo-location';
import { API_URL } from '../../constants/Config';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://10.253.45.172:5000';
//const API_URL = 'http://172.29.65.172:5000';
// ─────────────────────────────────────────────
// SWIPE BUTTON
// ─────────────────────────────────────────────
const SwipeButton = ({ onSwipeSuccess, isClockedIn }: any) => {
  const [swiped, setSwiped] = useState(false);
  const BUTTON_HEIGHT = 62;
  const BUTTON_WIDTH = Dimensions.get('window').width - 40;
  const SWIPEABLE_DIMENSIONS = BUTTON_WIDTH - BUTTON_HEIGHT;
  const translateX = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => {
        if (!swiped && g.dx > 0 && g.dx <= SWIPEABLE_DIMENSIONS) {
          translateX.setValue(g.dx);
        }
      },
      onPanResponderRelease: (_, g) => {
        if (!swiped) {
          if (g.dx > SWIPEABLE_DIMENSIONS * 0.8) {
            Animated.timing(translateX, {
              toValue: SWIPEABLE_DIMENSIONS,
              duration: 200,
              useNativeDriver: false,
            }).start(() => {
              setSwiped(true);
              onSwipeSuccess();
            });
          } else {
            Animated.spring(translateX, { toValue: 0, useNativeDriver: false }).start();
          }
        }
      },
    })
  ).current;

  const gradientColors: [string, string] = isClockedIn
    ? ['#B91C1C', '#EF4444']
    : ['#059669', '#34D399'];

  const thumbColor = isClockedIn ? '#EF4444' : '#059669';
  const label = swiped ? 'PROCESSING...' : isClockedIn ? 'SWIPE TO PUNCH OUT' : 'SWIPE TO PUNCH IN';
  const icon = swiped ? 'check-circle' : 'fingerprint';

  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[styles.swipeContainer, { width: BUTTON_WIDTH, height: BUTTON_HEIGHT }]}
    >
      <Text style={styles.swipeText}>{label}</Text>
      <Animated.View
        style={[
          styles.swipeThumb,
          { height: BUTTON_HEIGHT - 10, width: BUTTON_HEIGHT - 10, transform: [{ translateX }] },
        ]}
        {...panResponder.panHandlers}
      >
        <MaterialCommunityIcons name={icon} size={30} color={thumbColor} />
      </Animated.View>
    </LinearGradient>
  );
};

// ─────────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────────
type StatCardProps = {
  value: number | string;
  label: string;
  accentColor: string;
  iconName: string;
  iconBg: string;
  iconColor: string;
};

const StatCard = ({ value, label, accentColor, iconName, iconBg, iconColor }: StatCardProps) => (
  <View style={styles.statCard}>
    <View style={[styles.statAccent, { backgroundColor: accentColor }]} />
    <View style={styles.statInner}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
    <View style={[styles.statIconWrap, { backgroundColor: iconBg }]}>
      <Ionicons name={iconName as any} size={16} color={iconColor} />
    </View>
  </View>
);

// ─────────────────────────────────────────────
// MINI METRIC
// ─────────────────────────────────────────────
type MiniMetricProps = { value: number | string; label: string; valueColor: string };

const MiniMetric = ({ value, label, valueColor }: MiniMetricProps) => (
  <View style={styles.miniCard}>
    <Text style={[styles.miniValue, { color: valueColor }]}>{value}</Text>
    <Text style={styles.miniLabel}>{label}</Text>
  </View>
);

// ─────────────────────────────────────────────
// ACTION CARD
// ─────────────────────────────────────────────
type ActionCardProps = {
  title: string;
  subtitle: string;
  iconBg: string;
  iconColor: string;
  iconName: string;
  iconLib?: 'ionicons' | 'fa5';
  badge?: number;
  onPress?: () => void;
};

const ActionCard = ({ title, subtitle, iconBg, iconColor, iconName, iconLib = 'ionicons', badge, onPress }: ActionCardProps) => (
  <TouchableOpacity style={styles.actionCard} activeOpacity={0.75} onPress={onPress}>
    <View style={[styles.actionIcon, { backgroundColor: iconBg }]}>
      {iconLib === 'fa5' ? (
        <FontAwesome5 name={iconName} size={20} color={iconColor} />
      ) : (
        <Ionicons name={iconName as any} size={20} color={iconColor} />
      )}
    </View>
    <View style={styles.actionText}>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionSub}>{subtitle}</Text>
    </View>
    {badge !== undefined && badge > 0 && (
      <View style={styles.notifBadge}>
        <Text style={styles.notifText}>{badge}</Text>
      </View>
    )}
    <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
  </TouchableOpacity>
);

// ─────────────────────────────────────────────
// MAIN HR DASHBOARD
// ─────────────────────────────────────────────
export default function HRDashboard({
  isClockedIn,
  setIsClockedIn,
}: any) {

  const { user } = useAuth();
  const [timeline, setTimeline] = useState<any[]>([]);
  const [dashboardStats, setDashboardStats] =
    useState({

      totalEmployees: 0,

      onDutyToday: 0,

      onLeave: 0,

      pendingRequests: 0,

    });
  const fetchTodayActivity = async () => {
    try {
      if (!user) return;

      const token = await user.getIdToken();

      const response = await fetch(
        `${API_URL}/api/attendance/today-activity`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setTimeline(data.timeline || []);
      }
    } catch (err) {
      console.log('Activity error:', err);
    }
  };

  const [seconds, setSeconds] = useState(0);
  // Timer
  useEffect(() => {
    let interval: any = null;
    if (isClockedIn) {
      interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    }
    return () => { if (interval) clearInterval(interval); };
  }, [isClockedIn]);

  const formatTime = (total: number) => ({
    h: Math.floor(total / 3600).toString().padStart(2, '0'),
    m: Math.floor((total % 3600) / 60).toString().padStart(2, '00'),
    s: (total % 60).toString().padStart(2, '0'),
  });

  const time = formatTime(seconds);

  // Fetch pending leave count
  useFocusEffect(
    useCallback(() => {

      const fetchDashboardStats =
        async () => {

          if (!user) return;

          try {

            const token =
              await user.getIdToken();

            const res = await fetch(

              `${API_URL}/api/dashboard/hr-stats`,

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

              setDashboardStats(data);

            }

          } catch (error) {

            console.error(error);

          }

        };

      fetchDashboardStats();
      fetchTodayActivity();
    }, [user])
  );

  // Clock in / out
  const handleSwipeAction = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Permission', 'Location required.');

      let location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      if (!user) return;

      const token = await user.getIdToken();
      const endpoint = isClockedIn ? '/clock-out/geofenced' : '/clock-in/geofenced';

      const response = await fetch(`${API_URL}/api/attendance${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          currentLat: location.coords.latitude,
          currentLng: location.coords.longitude,
        }),
      });

      const responseText = await response.text();
      let data: any;
      try { data = JSON.parse(responseText); } catch { data = { message: responseText }; }

      if (!response.ok) {
        const msg = data.message?.toLowerCase() || '';
        if (msg.includes('already') && msg.includes('in')) {
          setIsClockedIn(true);
        } else if (msg.includes('not clocked') || msg.includes('no clock-in')) {
          setIsClockedIn(false);
        } else {
          Alert.alert('Error', data.message || 'Failed');
        }
        return;
      }

      setIsClockedIn(!isClockedIn);
      fetchTodayActivity();
      Alert.alert('Success', data.message);
    } catch (error: any) {
      console.error(error);
      Alert.alert('Connection Error', 'Check server connection.');
    }
  };

  return (
    <View style={styles.container}>

      {/* ── SECTION LABEL ── */}
      <Text style={styles.sectionLabel}>TODAY'S ATTENDANCE</Text>

      {/* ── TIMER CARD ── */}
      <LinearGradient
        colors={['#4B2ABB', '#6D3FC8', '#8B5CF6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.timerCard}
      >
        <View style={styles.timerDecCircle} />

        <View style={styles.timerHeader}>
          <Text style={styles.timerTitle}>Working Hours</Text>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>

        <View style={styles.timerDisplay}>
          {[
            { val: time.h, lbl: 'Hour' },
            { val: time.m, lbl: 'Min' },
            { val: time.s, lbl: 'Sec' },
          ].map((item, idx) => (
            <React.Fragment key={item.lbl}>
              <View style={styles.timeBlock}>
                <Text style={styles.timeNum}>{item.val}</Text>
                <Text style={styles.timeLbl}>{item.lbl}</Text>
              </View>
              {idx < 2 && <Text style={styles.colon}>:</Text>}
            </React.Fragment>
          ))}
        </View>

        <View style={styles.statusPill}>
          <View style={[styles.statusDot, { backgroundColor: isClockedIn ? '#34D399' : '#F59E0B' }]} />
          <Text style={styles.statusPillText}>
            Status: {isClockedIn ? 'On Duty' : 'Off Duty'}
          </Text>
        </View>
      </LinearGradient>

      {/* ── SECTION LABEL ── */}
      <Text style={styles.sectionLabel}>CHECK IN / OUT</Text>

      {/* ── SWIPE BUTTON ── */}
      <View style={{ alignItems: 'center', marginBottom: 20 }}>
        <SwipeButton
          key={isClockedIn ? 'BUTTON_RED' : 'BUTTON_GREEN'}
          onSwipeSuccess={handleSwipeAction}
          isClockedIn={isClockedIn}
        />
      </View>

      {/* ── SECTION LABEL ── */}
      <Text style={styles.sectionLabel}>OVERVIEW</Text>

      {/* ── TOP STATS ── */}
      <View style={styles.statsRow}>
        <StatCard
          value={dashboardStats.pendingRequests}
          label="Pending requests"
          accentColor="#F59E0B"
          iconName="time-outline"
          iconBg="#FEF3C7"
          iconColor="#D97706"
        />
        <StatCard
          value={dashboardStats.totalEmployees}
          label="Total employees"
          accentColor="#8B5CF6"
          iconName="people-outline"
          iconBg="#EDE9FE"
          iconColor="#7C3AED"
        />
      </View>
      <Text style={styles.sectionLabel}>
        TODAY'S ACTIVITY
      </Text>

      <View style={styles.activityCard}>
        {timeline.length === 0 ? (
          <Text style={styles.emptyText}>
            No activity today
          </Text>
        ) : (
          timeline.map((item: any, index) => (
            <View
              key={index}
              style={styles.activityRow}
            >
              <View
                style={[
                  styles.activityDot,
                  {
                    backgroundColor:
                      item.type === 'CLOCK_IN'
                        ? '#10B981'
                        : item.type === 'CLOCK_OUT'
                          ? '#EF4444'
                          : '#F59E0B',
                  },
                ]}
              />

              <Text style={styles.activityType}>
                {item.type === 'CLOCK_IN'
                  ? 'Punch In'
                  : item.type === 'CLOCK_OUT'
                    ? 'Punch Out'
                    : 'Break'}
              </Text>

              <Text style={styles.activityTime}>
                {item.type === 'BREAK'
                  ? item.duration
                  : new Date(item.time).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* ── MINI METRICS ── */}
      <View style={styles.miniRow}>
        <MiniMetric value={dashboardStats.onDutyToday} label="On Duty Today" valueColor="#059669" />
        <MiniMetric value={dashboardStats.onLeave} label="On Leave" valueColor="#EF4444" />
      </View>

      {/* ── SECTION LABEL ── */}
      <Text style={styles.sectionLabel}>HR MANAGEMENT</Text>

      {/* ── ACTION CARDS ── */}
      <View style={styles.actionList}>
        <ActionCard
          title="Leave Approvals"
          subtitle="Review pending requests"
          iconBg="#E6F1FB"
          iconColor="#185FA5"
          iconName="checkmark-done-outline"
          badge={dashboardStats.pendingRequests}
          onPress={() => router.push('/hr/leave-approvals')}
        />
        <ActionCard
          title="Add Employee"
          subtitle="Onboard new staff"
          iconBg="#EDE9FE"
          iconColor="#6D28D9"
          iconName="person-add-outline"
          onPress={() => router.push('/hr/add-employee')}
        />
        <ActionCard
          title="Attendance Reports"
          subtitle="View monthly logs"
          iconBg="#D1FAE5"
          iconColor="#065F46"
          iconName="stats-chart-outline"

          onPress={() =>
            router.push(
              '/hr/attendance-logs'
            )
          }
        />
        <ActionCard
          title="Team Management"
          subtitle="Assign managers"
          iconBg="#FEF3C7"
          iconColor="#92400E"
          iconName="people-outline"
          onPress={() => router.push('/hr/team-management')}
        />
        <ActionCard
          title="Delete Employee"
          subtitle="Remove employee account"
          iconBg="#FEE2E2"
          iconColor="#DC2626"
          iconName="trash-outline"
          onPress={() =>
            router.push('/hr/delete-employee')
          }
        />
      </View>

    </View>
  );
}

// ─────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#F5F4FA',
  },

  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginTop: 4,
  },

  // ── Timer card (copied from EmployeeDashboard) ──
  timerCard: {
    borderRadius: 24,
    paddingVertical: 24,
    paddingHorizontal: 22,
    alignItems: 'center',
    marginBottom: 20,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
  },
  timerDecCircle: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  timerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 22,
  },
  timerTitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(52,211,153,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.3)',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 20,
    gap: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  liveText: {
    color: '#6EE7B7',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  timerDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    gap: 6,
  },
  timeBlock: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    minWidth: 76,
  },
  timeNum: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -1,
    lineHeight: 34,
  },
  timeLbl: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  colon: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 16,
  },
  statusPill: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 100,
    paddingVertical: 11,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusPillText: { color: '#111827', fontSize: 14, fontWeight: '700' },

  // ── Swipe button ──
  swipeContainer: {
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  swipeText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.2,
    paddingLeft: 52,
  },
  swipeThumb: {
    position: 'absolute',
    left: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  activityCard: {
  backgroundColor: '#FFFFFF',
  borderRadius: 18,
  padding: 16,
  marginBottom: 20,
  elevation: 2,
  shadowColor: '#000',
  shadowOpacity: 0.08,
  shadowRadius: 6,
},

activityRow: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingVertical: 12,
},

activityDot: {
  width: 10,
  height: 10,
  borderRadius: 5,
  marginRight: 12,
},

activityType: {
  flex: 1,
  fontSize: 14,
  fontWeight: '600',
  color: '#111827',
},

activityTime: {
  fontSize: 14,
  fontWeight: '700',
  color: '#374151',
},

emptyText: {
  textAlign: 'center',
  color: '#9CA3AF',
},

  // ── Stats row ──
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  statAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderRadius: 2,
  },
  statInner: { flex: 1, paddingLeft: 10 },
  statValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1A0F3C',
    letterSpacing: -1,
    lineHeight: 30,
  },
  statLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  statIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Mini metrics ──
  miniRow: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  miniCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  miniValue: { fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  miniLabel: {
    fontSize: 9,
    color: '#9CA3AF',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: 4,
  },

  // ── Action cards ──
  actionList: { gap: 10 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    elevation: 2,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  actionText: { flex: 1 },
  actionTitle: { fontSize: 14, fontWeight: '700', color: '#1A0F3C', marginBottom: 2 },
  actionSub: { fontSize: 11, color: '#9CA3AF', fontWeight: '500' },
  notifBadge: {
    backgroundColor: '#EF4444',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  notifText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
});