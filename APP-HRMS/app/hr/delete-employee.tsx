import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
    StyleSheet,Platform,
} from 'react-native';
import { API_URL } from '../../constants/Config';
import { useAuth } from '../../context/authContext';
//const API_URL = 'http://192.168.1.70:5000';
//const API_URL = 'http://172.29.65.172:5000';
export default function DeleteEmployeeScreen() {

    const { user, loading: authLoading } = useAuth();

    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {

        if (
            !authLoading &&
            user
        ) {
            fetchEmployees();
        }

    }, [user, authLoading]);

    const fetchEmployees = async () => {
        try {

            if (!user) return;

            const token = await user.getIdToken();

            const response = await fetch(
                `${API_URL}/api/employees/all`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const data = await response.json();

            if (response.ok) {

                setEmployees(data.data || []);

            }

        } catch (error) {

            console.error(error);

        } finally {

            setLoading(false);

        }
    };
    const deleteEmployee = async (employeeId: string) => {

        console.log("DELETE CLICKED");
        console.log("Employee ID:", employeeId);

        try {

            if (!user) {
                console.log("NO USER FOUND");
                return;
            }

            const token = await user.getIdToken();

            console.log("TOKEN RECEIVED");

            const response = await fetch(
                `${API_URL}/api/employees/deactivate/${employeeId}`,
                {
                    method: 'PUT',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            console.log("STATUS:", response.status);

            const data = await response.json();

            console.log("RESPONSE:", data);

            if (response.ok) {

                Alert.alert(
                    'Success',
                    data.message || 'Employee deleted'
                );

                fetchEmployees();

            } else {

                Alert.alert(
                    'Error',
                    data.message
                );

            }

        } catch (error) {

            console.error("DELETE ERROR:", error);

            Alert.alert(
                'Error',
                'Delete failed'
            );

        }
    };
    const confirmDelete = (employee: any) => {

    if (Platform.OS === 'web') {

        const confirmed = window.confirm(
            `Delete ${employee.first_name}?`
        );

        if (confirmed) {
            deleteEmployee(employee.id);
        }

        return;
    }

    Alert.alert(
        'Delete Employee',
        `Delete ${employee.first_name}?`,
        [
            {
                text: 'Cancel',
                style: 'cancel',
            },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: () =>
                    deleteEmployee(employee.id),
            },
        ]
    );
};
    return (
        <View style={styles.container}>
            <Text style={styles.title}>
                Employee Management
            </Text>

            {loading ? (
                <ActivityIndicator size="large" />
            ) : (
                <FlatList
                    data={employees}
                    keyExtractor={(item: any) => item.id.toString()}
                    renderItem={({ item }) => (
                        <View style={styles.card}>

                            <View>

                                <Text style={styles.name}>
                                    {item.first_name} {item.last_name}
                                </Text>

                                <Text style={styles.email}>
                                    {item.email}
                                </Text>

                                <Text style={styles.role}>
                                    {item.role}
                                </Text>

                            </View>

                            <TouchableOpacity
                                style={styles.deleteButton}
                                onPress={() => {
                                    alert("CONFIRM CALLED");
                                    confirmDelete(item);
                                }}
                            >
                                <Text style={styles.deleteText}>
                                    Deactivate
                                </Text>
                            </TouchableOpacity>

                        </View>
                    )}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    card: {
        backgroundColor: '#FFF',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    name: {
        fontSize: 16,
        fontWeight: '700',
    },

    email: {
        color: '#6B7280',
        marginTop: 4,
    },

    role: {
        color: '#4B2ABB',
        marginTop: 4,
    },

    deleteButton: {
        backgroundColor: '#DC2626',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
    },

    deleteText: {
        color: '#FFF',
        fontWeight: '600',
    },
});