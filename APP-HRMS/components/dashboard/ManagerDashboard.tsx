import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/authContext';
import * as Location from 'expo-location';
import { API_URL } from '../../constants/Config';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://10.253.45.172:5000';
//const API_URL = 'http://172.29.65.172:5000';
// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
type TeamMember = {
  id: string;
  first_name: string;
  last_name: string;
  role?: string;
  status?: 'present' | 'absent' | 'leave';
};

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
// MEMBER CARD
// ─────────────────────────────────────────────
const MemberCard = ({ member }: { member: TeamMember }) => {
  const initials = `${member.first_name?.[0] ?? ''}${member.last_name?.[0] ?? ''}`.toUpperCase();
  const status = member.status ?? 'present';

  const badgeStyle = {
    present: { bg: '#D1FAE5', text: '#065F46', label: 'On Duty' },
    absent: { bg: '#FEE2E2', text: '#991B1B', label: 'Absent' },
    leave: { bg: '#FEF3C7', text: '#92400E', label: 'On Leave' },
  }[status];

  return (
    <View style={styles.memberCard}>
      <View style={styles.memberInitials}>
        <Text style={styles.memberInitialsText}>{initials}</Text>
      </View>
      <View style={styles.memberInfo}>
        <Text style={styles.memberName}>{member.first_name} {member.last_name}</Text>
        <Text style={styles.memberRole}>{member.role ?? 'Employee'}</Text>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: badgeStyle.bg }]}>
        <Text style={[styles.statusBadgeText, { color: badgeStyle.text }]}>{badgeStyle.label}</Text>
      </View>
    </View>
  );
};

// ─────────────────────────────────────────────
// MINI METRIC
// ─────────────────────────────────────────────
const MiniMetric = ({ value, label, valueColor }: { value: number | string; label: string; valueColor: string }) => (
  <View style={styles.miniCard}>
    <Text style={[styles.miniValue, { color: valueColor }]}>{value}</Text>
    <Text style={styles.miniLabel}>{label}</Text>
  </View>
);

// ─────────────────────────────────────────────
// MAIN MANAGER DASHBOARD
// ─────────────────────────────────────────────
export default function ManagerDashboard({
  isClockedIn,
  setIsClockedIn,
}: any) {

  const { user } = useAuth();
  const [timeline, setTimeline] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] =
    useState<TeamMember[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [presentCount, setPresentCount] =
    useState(0);

  const [absentCount, setAbsentCount] =
    useState(0);

  const [seconds, setSeconds] =
    useState(0);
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
    m: Math.floor((total % 3600) / 60).toString().padStart(2, '0'),
    s: (total % 60).toString().padStart(2, '0'),
  });

  const time = formatTime(seconds);

  // Fetch team
  const fetchTeam = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`${API_URL}/api/manager/team`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setTeamMembers(data.members ?? data ?? []);
        const members = data.members ?? data ?? [];
        setPresentCount(members.filter((m: TeamMember) => m.status === 'present').length);
        setAbsentCount(members.filter((m: TeamMember) => m.status === 'absent').length);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchTeam();
      fetchTodayActivity();
    }, [fetchTeam])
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
      <Text style={styles.sectionLabel}>MY TEAM OVERVIEW</Text>

      {/* ── TEAM SIZE CARD ── */}
      <View style={styles.overviewCard}>
        <View style={styles.overviewIcon}>
          <Ionicons name="people" size={22} color="#7C3AED" />
        </View>
        <View>
          <Text style={styles.overviewLabel}>Total Members</Text>
          <Text style={styles.overviewValue}>{teamMembers.length} Employees</Text>
        </View>
      </View>

      {/* ── PRESENT / ABSENT ── */}
      <View style={styles.miniRow}>
        <MiniMetric value={presentCount} label="Present Today" valueColor="#059669" />
        <MiniMetric value={absentCount} label="Absent Today" valueColor="#EF4444" />
      </View>

      {/* ── TEAM MEMBERS ── */}
      <View style={styles.memberSectionHeader}>
        <Text style={styles.sectionLabel}>TEAM MEMBERS</Text>
        <TouchableOpacity style={styles.refreshBtn} onPress={fetchTeam}>
          <Ionicons name="refresh-outline" size={15} color="#7C3AED" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#4B2ABB" style={{ marginVertical: 24 }} />
      ) : teamMembers.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={32} color="#D1D5DB" />
          <Text style={styles.emptyText}>No team members assigned yet.</Text>
        </View>
      ) : (
        <View style={styles.memberList}>
          {teamMembers.map((m) => (
            <MemberCard key={m.id} member={m} />
          ))}
        </View>
      )}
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

      {/* ── SECTION LABEL ── */}
      <Text style={[styles.sectionLabel, { marginTop: 8 }]}>MANAGEMENT</Text>

      {/* ── ACTION BUTTONS ── */}
      <View style={styles.actionGrid}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() =>
            router.push(
              '/hr/attendance-logs'
            )
          }
          style={styles.actionCardWrap}
        >
          <LinearGradient
            colors={['#4B2ABB', '#7C3AED']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.actionCard}
          >
            <View style={styles.actionIconWrap}>
              <Ionicons name="calendar-outline" size={20} color="#fff" />
            </View>
            <Text style={styles.actionTitle}>View Attendance</Text>
            <Text style={styles.actionSub}>Team logs</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() =>
            router.push({
              pathname: '/tasks',
              params: { openCreate: 'true' },
            })
          }
          style={styles.actionCardWrap}
        >
          <LinearGradient
            colors={['#D97706', '#FBBF24']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.actionCard}
          >
            <View style={styles.actionIconWrap}>
              <Ionicons name="list-outline" size={20} color="#fff" />
            </View>
            <Text style={styles.actionTitle}>Assign Tasks</Text>
            <Text style={styles.actionSub}>Delegate work</Text>
          </LinearGradient>
        </TouchableOpacity>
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

  // ── Timer card ──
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
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#34D399' },
  liveText: { color: '#6EE7B7', fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  timerDisplay: { flexDirection: 'row', alignItems: 'center', marginBottom: 22, gap: 6 },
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
  timeNum: { color: '#FFFFFF', fontSize: 30, fontWeight: '700', letterSpacing: -1, lineHeight: 34 },
  timeLbl: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 4,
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
  colon: { color: 'rgba(255,255,255,0.4)', fontSize: 26, fontWeight: '700', marginBottom: 16 },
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

  // ── Overview card ──
  overviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  overviewIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overviewLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  overviewValue: { fontSize: 20, fontWeight: '700', color: '#1A0F3C', letterSpacing: -0.5 },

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
  miniValue: { fontSize: 22, fontWeight: '700', letterSpacing: -0.5 },
  miniLabel: {
    fontSize: 9,
    color: '#9CA3AF',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginTop: 4,
  },

  // ── Team members ──
  memberSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  refreshBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  memberList: { gap: 8, marginBottom: 16 },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    elevation: 1,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  memberInitials: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  memberInitialsText: { fontSize: 13, fontWeight: '700', color: '#6D28D9' },
  memberInfo: { flex: 1 },
  memberName: { fontSize: 13, fontWeight: '700', color: '#1A0F3C' },
  memberRole: { fontSize: 10, color: '#9CA3AF', fontWeight: '500', marginTop: 2 },
  statusBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 20 },
  statusBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.3 },

  // ── Empty state ──
  emptyState: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EEEEEE',
    marginBottom: 16,
    gap: 8,
  },
  // ── Action grid ──
  actionGrid: { flexDirection: 'row', gap: 10 },
  actionCardWrap: {
    flex: 1,
    borderRadius: 18,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  actionCard: { padding: 18, minHeight: 120, justifyContent: 'flex-end', gap: 6 },
  actionIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  actionTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  actionSub: { color: 'rgba(255,255,255,0.55)', fontSize: 10, fontWeight: '500' },
});