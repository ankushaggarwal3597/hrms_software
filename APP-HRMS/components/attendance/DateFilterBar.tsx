import React, { useState } from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

// ======================================
// TYPES
// ======================================

type Props = {
  selectedRange: string;
  setSelectedRange: (value: string) => void;
  selectedDate: Date | null;
  setSelectedDate: (date: Date) => void;
};

// ======================================
// RANGES
// ======================================

const RANGES = [
  { key: 'today',  label: 'Today',  icon: null },
  { key: 'week',   label: 'Week',   icon: null },
  { key: 'month',  label: 'Month',  icon: null },
  { key: 'custom', label: 'Custom', icon: 'calendar-outline' },
];

// ======================================
// COMPONENT
// ======================================

export default function DateFilterBar({
  selectedRange,
  setSelectedRange,
  selectedDate,
  setSelectedDate,
}: Props) {
  const [open, setOpen] = useState(false);

  const handleConfirm = (date: Date) => {
    setSelectedDate(date);
    setSelectedRange('custom');
    setOpen(false);
  };

  const customLabel =
    selectedRange === 'custom' && selectedDate
      ? selectedDate.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
        })
      : 'Custom';

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        {RANGES.map(({ key, label, icon }) => {
          const active = selectedRange === key;
          const displayLabel = key === 'custom' ? customLabel : label;

          return (
            <TouchableOpacity
              key={key}
              activeOpacity={0.75}
              onPress={() => {
                if (key === 'custom') {
                  setOpen(true);
                } else {
                  setSelectedRange(key);
                }
              }}
              style={[styles.button, active && styles.activeButton]}
            >
              <Text style={[styles.text, active && styles.activeText]}>
                {displayLabel}
              </Text>
              {icon && (
                <Ionicons
                  name={icon as any}
                  size={13}
                  color={active ? '#FFFFFF' : '#9CA3AF'}
                  style={{ marginLeft: 5 }}
                />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <DateTimePickerModal
        isVisible={open}
        mode="date"
        onConfirm={handleConfirm}
        onCancel={() => setOpen(false)}
        maximumDate={new Date()}
      />
    </View>
  );
}

// ======================================
// STYLES
// ======================================

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },

  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 0.5,
    borderColor: 'rgba(75,42,187,0.08)',
    elevation: 2,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },

  button: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F4FA',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },

  activeButton: {
    backgroundColor: '#4B2ABB',
    borderColor: '#4B2ABB',
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },

  text: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },

  activeText: {
    color: '#FFFFFF',
  },
});