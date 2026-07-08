import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Alert,
  Animated,
  PanResponder,
  Dimensions,
  TouchableOpacity,
} from 'react-native';

import {
  FontAwesome5,
  MaterialCommunityIcons,
} from '@expo/vector-icons';

import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { API_URL } from '../../constants/Config';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://10.253.45.172:5000';
//const API_URL = 'http://172.29.65.172:5000';
// ─────────────────────────────────────────────
// SWIPE BUTTON
// ─────────────────────────────────────────────
const SwipeButton = ({
  onSwipeSuccess,
  isClockedIn,
}: any) => {

  const [swiped, setSwiped] =
    useState(false);
  const BUTTON_HEIGHT = 62;

  const BUTTON_WIDTH =
    Dimensions.get('window').width - 40;

  const SWIPEABLE_DIMENSIONS =
    BUTTON_WIDTH - BUTTON_HEIGHT;

  const translateX =
    useRef(new Animated.Value(0)).current;

  // RESET BUTTON AFTER CLOCK IN/OUT
  useEffect(() => {
    setSwiped(false);

    translateX.setValue(0);
  }, [isClockedIn]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,

      onPanResponderMove: (_, g) => {
        if (
          !swiped &&
          g.dx > 0 &&
          g.dx <= SWIPEABLE_DIMENSIONS
        ) {
          translateX.setValue(g.dx);
        }
      },

      onPanResponderRelease: (_, g) => {
        if (!swiped) {
          if (
            g.dx >
            SWIPEABLE_DIMENSIONS * 0.8
          ) {
            Animated.timing(translateX, {
              toValue: SWIPEABLE_DIMENSIONS,
              duration: 200,
              useNativeDriver: false,
            }).start(() => {
              setSwiped(true);

              onSwipeSuccess();
            });
          } else {
            Animated.spring(translateX, {
              toValue: 0,
              useNativeDriver: false,
            }).start();
          }
        }
      },
    })
  ).current;

  const gradientColors: [string, string] =
    isClockedIn
      ? ['#B91C1C', '#EF4444']
      : ['#059669', '#34D399'];

  const thumbColor = isClockedIn
    ? '#EF4444'
    : '#059669';

  const label = swiped
    ? 'PROCESSING...'
    : isClockedIn
      ? 'SWIPE TO PUNCH OUT'
      : 'SWIPE TO PUNCH IN';

  const icon = swiped
    ? 'check-circle'
    : 'fingerprint';

  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={[
        styles.swipeContainer,
        {
          width: BUTTON_WIDTH,
          height: BUTTON_HEIGHT,
        },
      ]}
    >
      <Text style={styles.swipeText}>
        {label}
      </Text>

      <Animated.View
        style={[
          styles.swipeThumb,
          {
            height: BUTTON_HEIGHT - 10,
            width: BUTTON_HEIGHT - 10,
            transform: [{ translateX }],
          },
        ]}
        {...panResponder.panHandlers}
      >
        <MaterialCommunityIcons
          name={icon}
          size={30}
          color={thumbColor}
        />
      </Animated.View>
    </LinearGradient>
  );
};

// ─────────────────────────────────────────────
// STATS STRIP
// ─────────────────────────────────────────────
const StatsStrip = ({ stats }: any) => (
  <View style={styles.statsRow}>
    {[
      {
        val: stats.todayTarget,
        label: "Today's target",
        color: '#4B2ABB',
      },
      {
        val: stats.lateDays,
        label: 'Late days',
        color: '#EF4444',
      },
      {
        val: stats.leaveLeft,
        label: 'Leave left',
        color: '#059669',
      },
    ].map((item) => (
      <View
        key={item.label}
        style={styles.statCard}
      >
        <Text
          style={[
            styles.statVal,
            { color: item.color },
          ]}
        >
          {item.val}
        </Text>

        <Text style={styles.statLabel}>
          {item.label}
        </Text>
      </View>
    ))}
  </View>
);

// ─────────────────────────────────────────────
// MAIN EMPLOYEE DASHBOARD
// ─────────────────────────────────────────────
export default function EmployeeDashboard({
  user,
  isClockedIn,
  setIsClockedIn,
}: any) {

  const [seconds, setSeconds] =
    useState(0);

  // DYNAMIC DASHBOARD STATS
  const [dashboardStats, setDashboardStats] =
    useState({
      todayTarget: '0h',
      lateDays: 0,
      leaveLeft: 0,
    });
  const [timeline, setTimeline] = useState([]);
  const [clockInTime, setClockInTime] =
    useState(null);

  // TIMER
  useEffect(() => {
    let interval;

    if (isClockedIn && clockInTime) {
      interval = setInterval(() => {
        const diff =
          Math.floor(
            (Date.now() -
              new Date(clockInTime).getTime()) /
            1000
          );

        setSeconds(diff);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isClockedIn, clockInTime]);

  // FETCH DASHBOARD STATS
  useEffect(() => {
    if (!user) return;

    fetchDashboardStats();
    fetchAttendanceStatus();
  }, [user]);

  const fetchDashboardStats = async () => {
    try {
      if (!user) return;

      const token =
        await user.getIdToken();

      const response = await fetch(
        `${API_URL}/api/attendance/dashboard/employee-stats`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const activityResponse = await fetch(
        `${API_URL}/api/attendance/today-activity`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (activityResponse.ok) {

        const activityData =
          await activityResponse.json();

        setTimeline(
          activityData.timeline || []
        );

      }
      const result =
        await response.json();

      if (response.ok) {
        setDashboardStats({
          todayTarget: '8.5h',

          lateDays:
            result.lateDays || 0,

          leaveLeft:
            result.leaveLeft || 0,
        });
      }

    } catch (error) {
      console.error(
        'Dashboard stats error:',
        error
      );
    }
  };
  const fetchAttendanceStatus =
    async () => {
      try {
        if (!user) return;

        const token =
          await user.getIdToken();

        const response = await fetch(
          `${API_URL}/api/attendance/current-status`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data =
          await response.json();

        console.log(
          'Attendance Status:',
          data
        );

        if (
          data.isClockedIn &&
          data.lastClockIn
        ) {
          setIsClockedIn(true);

          setClockInTime(
            data.lastClockIn
          );

          const diff = Math.floor(
            (
              Date.now() -
              new Date(
                data.lastClockIn
              ).getTime()
            ) / 1000
          );

          setSeconds(
            data.totalWorkedSeconds + diff
          );
        } else {
          setIsClockedIn(false);

          setSeconds(
            data.totalWorkedSeconds || 0
          );
        }
      } catch (error) {
        console.log(
          'Status error:',
          error
        );
      }
    };

  const formatTime = (total: number) => ({
    h: Math.floor(total / 3600)
      .toString()
      .padStart(2, '0'),

    m: Math.floor((total % 3600) / 60)
      .toString()
      .padStart(2, '0'),

    s: (total % 60)
      .toString()
      .padStart(2, '0'),
  });

  const time = formatTime(seconds);

  const handleSwipeAction = async () => {
    try {

      let { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        return Alert.alert(
          'Permission',
          'Location required.'
        );
      }

      let location =
        await Location.getCurrentPositionAsync({
          accuracy:
            Location.Accuracy.Highest,
        });

      if (!user) return;

      const token =
        await user.getIdToken();

      const endpoint = isClockedIn
        ? '/clock-out/geofenced'
        : '/clock-in/geofenced';

      const response = await fetch(
        `${API_URL}/api/attendance${endpoint}`,
        {
          method: 'POST',

          headers: {
            'Content-Type':
              'application/json',

            Authorization:
              `Bearer ${token}`,
          },

          body: JSON.stringify({
            currentLat:
              location.coords.latitude,

            currentLng:
              location.coords.longitude,
          }),
        }
      );

      const responseText =
        await response.text();

      let data: any;

      try {
        data = JSON.parse(responseText);
      } catch {
        data = {
          message: responseText,
        };
      }

      if (!response.ok) {

        const msg =
          data.message?.toLowerCase() || '';

        if (
          msg.includes('already') &&
          msg.includes('in')
        ) {
          setIsClockedIn(true);

        } else if (
          msg.includes('not clocked') ||
          msg.includes('no clock-in')
        ) {
          setIsClockedIn(false);

        } else {
          Alert.alert(
            'Error',
            data.message || 'Failed'
          );
        }

        return;
      }

      if (!isClockedIn) {
        setIsClockedIn(true);
        setClockInTime(
          data.attendance.last_clock_in
        );
      } else {
        setIsClockedIn(false);
      }

      // REFRESH STATS AFTER ACTION
      fetchDashboardStats();

      Alert.alert(
        'Success',
        data.message
      );

    } catch (error: any) {

      console.error(error);

      Alert.alert(
        'Connection Error',
        'Check server connection.'
      );
    }
  };

  return (
    <View style={styles.content}>

      <Text style={styles.sectionLabel}>
        TODAY'S ATTENDANCE
      </Text>

      <LinearGradient
        colors={[
          '#4B2ABB',
          '#6D3FC8',
          '#8B5CF6',
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.timerCard}
      >
        <View style={styles.timerDecCircle} />

        <View style={styles.timerHeader}>
          <Text style={styles.timerTitle}>
            Working Hours
          </Text>

          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />

            <Text style={styles.liveText}>
              LIVE
            </Text>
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
                <Text style={styles.timeNum}>
                  {item.val}
                </Text>

                <Text style={styles.timeLbl}>
                  {item.lbl}
                </Text>
              </View>

              {idx < 2 && (
                <Text style={styles.colon}>
                  :
                </Text>
              )}
            </React.Fragment>
          ))}
        </View>

        <View style={styles.statusPill}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor:
                  isClockedIn
                    ? '#34D399'
                    : '#F59E0B',
              },
            ]}
          />

          <Text style={styles.statusPillText}>
            Status:{' '}
            {isClockedIn
              ? 'On Duty'
              : 'Off Duty'}
          </Text>
        </View>
      </LinearGradient>

      <Text style={styles.sectionLabel}>
        CHECK IN / OUT
      </Text>

      <View
        style={{
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <SwipeButton
          key={
            isClockedIn
              ? 'BUTTON_RED'
              : 'BUTTON_GREEN'
          }
          onSwipeSuccess={
            handleSwipeAction
          }
          isClockedIn={isClockedIn}
        />
      </View>

      {/* DYNAMIC STATS */}
      <StatsStrip
        stats={dashboardStats}
      />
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
                {
                  item.type === 'CLOCK_IN'
                    ? 'Punch In'
                    : item.type === 'CLOCK_OUT'
                      ? 'Punch Out'
                      : 'Break'
                }
              </Text>

              <Text style={styles.activityTime}>
                {
                  item.type === 'BREAK'
                    ? item.duration
                    : new Date(
                      item.time
                    ).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                }
              </Text>

            </View>

          ))

        )}
      </View>
      <Text style={styles.sectionLabel}>
        QUICK ACTIONS
      </Text>

      <View style={styles.actionGrid}>

        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.85}
          onPress={() =>
            router.push('/leave-request')
          }
        >
          <LinearGradient
            colors={[
              '#374151',
              '#4B5563',
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.actionGradient}
          >
            <View
              style={styles.actionIconWrap}
            >
              <FontAwesome5
                name="walking"
                size={20}
                color="#D1D5DB"
              />
            </View>

            <Text style={styles.actionTitle}>
              Request Leave
            </Text>

            <Text style={styles.actionSub}>
              Apply for time off
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.85}

          onPress={() =>
            router.push(
              '/employee/attendance-logs'
            )
          }
        >
          <LinearGradient
            colors={[
              '#4C1D95',
              '#6D28D9',
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.actionGradient}
          >
            <View
              style={styles.actionIconWrap}
            >
              <FontAwesome5
                name="file-invoice"
                size={20}
                color="#DDD6FE"
              />
            </View>

            <Text style={styles.actionTitle}>
              My Reports
            </Text>

            <Text style={styles.actionSub}>
              View attendance logs
            </Text>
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
  content: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#F5F4FA',
  },

  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginTop: 4,
  },

  // Timer card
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
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusPillText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
  },

  // Swipe button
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

  // Stats strip
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F0EFF8',
    elevation: 2,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  statVal: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A0F3C',
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#9CA3AF',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: 3,
    textAlign: 'center',
  },

  // Action cards
  actionGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  actionCard: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  actionGradient: {
    padding: 18,
    minHeight: 120,
    justifyContent: 'flex-end',
  },
  actionIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  actionTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
  },
  actionSub: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '500',
  },
});