import React from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';

// ======================================
// TYPES
// ======================================

type Props = {
  selectedStatus: string;
  setSelectedStatus: (status: string) => void;
  searchText: string;
  setSearchText: (text: string) => void;
};

// ======================================
// STATUS OPTIONS
// ======================================

const STATUSES = [
  { key: 'all',      label: 'All',       icon: 'apps-outline' },
  { key: 'present',  label: 'Present',   icon: 'checkmark-circle-outline' },
  { key: 'half-day', label: 'Half-day',  icon: 'remove-circle-outline' },
  { key: 'absent',   label: 'Absent',    icon: 'close-circle-outline' },
];

// ======================================
// COMPONENT
// ======================================

export default function AttendanceFilters({
  selectedStatus,
  setSelectedStatus,
  searchText,
  setSearchText,
}: Props) {
  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.headerRow}>
        <View style={styles.iconWrap}>
          <Ionicons name="options-outline" size={14} color="#4B2ABB" />
        </View>
        <Text style={styles.heading}>Filters</Text>
      </View>

      {/* SEARCH BAR */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={16} color="#9CA3AF" />
        <TextInput
          placeholder="Search by name, role, or date…"
          placeholderTextColor="#9CA3AF"
          value={searchText}
          onChangeText={setSearchText}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {searchText.length > 0 && (
          <TouchableOpacity onPress={() => setSearchText('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={16} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      {/* STATUS CHIPS */}
      <View style={styles.statusRow}>
        {STATUSES.map(({ key, label, icon }) => {
          const active = selectedStatus === key;
          return (
            <TouchableOpacity
              key={key}
              activeOpacity={0.75}
              onPress={() => setSelectedStatus(key)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Ionicons
                name={icon as any}
                size={13}
                color={active ? '#FFFFFF' : '#9CA3AF'}
                style={{ marginRight: 5 }}
              />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

    </View>
  );
}

// ======================================
// STYLES
// ======================================

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: -20,
    borderRadius: 20,
    padding: 16,
    elevation: 8,
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    zIndex: 10,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },

  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  heading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A0F3C',
    letterSpacing: 0.2,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F4FA',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(75,42,187,0.08)',
    gap: 10,
  },

  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
    fontWeight: '400',
    padding: 0,
  },

  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F4FA',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },

  chipActive: {
    backgroundColor: '#4B2ABB',
    borderColor: '#4B2ABB',
    shadowColor: '#4B2ABB',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },

  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },

  chipTextActive: {
    color: '#FFFFFF',
  },
});