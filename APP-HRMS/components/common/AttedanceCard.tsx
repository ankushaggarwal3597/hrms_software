import React, {
  useState,
  useEffect,
  useRef,
} from 'react';

import {
  StyleSheet,
  Text,
  View,
  Alert,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';

import { MaterialCommunityIcons } from '@expo/vector-icons';

import { LinearGradient } from 'expo-linear-gradient';

import * as Location from 'expo-location';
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

  const thumbColor =
    isClockedIn
      ? '#EF4444'
      : '#059669';

  const label =
    swiped
      ? 'PROCESSING...'
      : isClockedIn
      ? 'SWIPE TO PUNCH OUT'
      : 'SWIPE TO PUNCH IN';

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
          name={
            swiped
              ? 'check-circle'
              : 'fingerprint'
          }
          size={30}
          color={thumbColor}
        />

      </Animated.View>

    </LinearGradient>

  );

};


// ─────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────

export default function AttendanceCard({
  user,
}: any) {

  const [isClockedIn, setIsClockedIn] =
    useState(false);

  const [seconds, setSeconds] =
    useState(0);

  useEffect(() => {

    let interval: any = null;

    if (isClockedIn) {

      interval = setInterval(() => {

        setSeconds((s) => s + 1);

      }, 1000);

    }

    return () => {

      if (interval) clearInterval(interval);

    };

  }, [isClockedIn]);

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
          accuracy: Location.Accuracy.Highest,
        });

      if (!user) return;

      const token =
        await user.getIdToken();

      const endpoint =
        isClockedIn
          ? '/clock-out/geofenced'
          : '/clock-in/geofenced';

      const response = await fetch(
        `${API_URL}/api/attendance${endpoint}`,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            currentLat: location.coords.latitude,
            currentLng: location.coords.longitude,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {

        Alert.alert(
          'Error',
          data.message || 'Failed'
        );

        return;

      }

      setIsClockedIn(!isClockedIn);

      Alert.alert(
        'Success',
        data.message
      );

    } catch (error) {

      console.error(error);

      Alert.alert(
        'Connection Error',
        'Check server connection.'
      );

    }

  };

  return (

    <View>

      {/* TIMER CARD */}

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
            {
              val: time.h,
              lbl: 'Hour',
            },
            {
              val: time.m,
              lbl: 'Min',
            },
            {
              val: time.s,
              lbl: 'Sec',
            },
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

            Status:
            {' '}
            {isClockedIn
              ? 'On Duty'
              : 'Off Duty'}

          </Text>

        </View>

      </LinearGradient>

      {/* SWIPE BUTTON */}

      <View
        style={{
          alignItems: 'center',
          marginVertical: 18,
        }}
      >

        <SwipeButton
          key={
            isClockedIn
              ? 'BUTTON_RED'
              : 'BUTTON_GREEN'
          }
          onSwipeSuccess={handleSwipeAction}
          isClockedIn={isClockedIn}
        />

      </View>

    </View>

  );

}


// ─────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────

const styles = StyleSheet.create({

  timerCard: {
    borderRadius: 24,
    paddingVertical: 24,
    paddingHorizontal: 22,
    alignItems: 'center',
    overflow: 'hidden',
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
  },

  timerDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    gap: 6,
  },

  timeBlock: {
    backgroundColor: 'rgba(255,255,255,0.12)',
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
  },

  timeLbl: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10,
    fontWeight: '600',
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

  swipeContainer: {
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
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
  },

});