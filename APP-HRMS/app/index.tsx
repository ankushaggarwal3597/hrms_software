// app/index.tsx

import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Image,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
} from "react-native";

import { router } from "expo-router";
import { FontAwesome } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase.config";
import { useAuth } from "../context/authContext";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { userRole } = useAuth();

  useEffect(() => {
    if (userRole) {
      router.replace("/(tabs)/dashboard");
    }
  }, [userRole]);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter both email and password.");
      return;
    }

    setIsLoggingIn(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);

      router.replace("/(tabs)/dashboard");
    } catch (error: any) {
      console.error(error);

      Alert.alert(
        "Login Failed",
        "Invalid email or password."
      );

      setIsLoggingIn(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#5B21B6"
      />

      {/* ===== Top Section ===== */}
      <View style={styles.topContainer}>
        <View style={styles.logoBackgroundCircle} />

        <Image
          source={require("../assets/images/wolf HR.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.brandTitle}>
          WOLF HR
        </Text>




        <Text style={styles.brandSubtitle}>
          Employee Management System
        </Text>
      </View>

      {/* ===== Bottom Form ===== */}
      <View style={styles.bottomContainer}>
        <Text style={styles.title}>Login</Text>

        <Text style={styles.subtitle}>
          Welcome back! Sign in to continue
        </Text>

        {/* Email */}
        <Text style={styles.label}>Email</Text>

        <View style={styles.inputContainer}>
          <FontAwesome
            name="envelope"
            size={18}
            color="#9CA3AF"
          />

          <TextInput
            style={styles.textInput}
            placeholder="login@wwit.com"
            placeholderTextColor="#9CA3AF"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        {/* Password */}
        <Text style={styles.label}>Password</Text>

        <View style={styles.inputContainer}>
          <FontAwesome
            name="lock"
            size={20}
            color="#9CA3AF"
          />

          <TextInput
            style={styles.textInput}
            placeholder="Password"
            placeholderTextColor="#9CA3AF"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
          />

          <TouchableOpacity
            onPress={() =>
              setShowPassword(!showPassword)
            }
          >
            <FontAwesome
              name={showPassword ? "eye" : "eye-slash"}
              size={18}
              color="#9CA3AF"
            />
          </TouchableOpacity>
        </View>

        {/* Forgot Password */}
        <TouchableOpacity>
          <Text style={styles.forgotPassword}>
            Forgot Password?
          </Text>
        </TouchableOpacity>

        {/* Login Button */}
        <TouchableOpacity
          onPress={handleLogin}
          disabled={isLoggingIn}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={["#7C3AED", "#5B21B6"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.loginButton}
          >
            {isLoggingIn ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.loginButtonText}>
                Login
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Footer */}
        <Text style={styles.footerText}>
          Version 1.0.0
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#5B21B6",
  },

  topContainer: {
    height: "26%",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },

  logoBackgroundCircle: {
    width: 200,
    height: 200,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 100,
    position: "absolute",
  },

  logo: {
    width: 170,
    height: 170,
    zIndex: 2,
  },

 brandTitle: {
  fontSize: 22,
  fontWeight: "700",
  color: "#FFFFFF",
  marginTop: -35, // was -10
},

  brandSubtitle: {
    fontSize: 13,
    color: "rgba(255,255,255,0.7)",
    marginTop: 4,
  },

  bottomContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 34,
  },

  title: {
    fontSize: 36,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
  },

  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: "#6B7280",
    marginBottom: 32,
  },

  label: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 10,
    fontWeight: "600",
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 18,
    height: 58,
    marginBottom: 20,

    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },

    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
  },

  textInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: "#111827",
  },

  forgotPassword: {
    color: "#6D28D9",
    textAlign: "right",
    marginBottom: 28,
    fontWeight: "600",
  },

  loginButton: {
    height: 58,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",

    shadowColor: "#6D28D9",
    shadowOffset: {
      width: 0,
      height: 8,
    },

    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },

  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.5,
  },

  footerText: {
    marginTop: 30,
    textAlign: "center",
    color: "#9CA3AF",
    fontSize: 12,
  },
});