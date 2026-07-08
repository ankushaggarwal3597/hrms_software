import { StyleSheet, Text, View } from "react-native";
import {decode} from 'base-64';
if (typeof atob === 'undefined') {global.atob = decode;}

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>👋 Hello, React Native!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#282c34",
  },
  text: {
    color: "#fff",
    fontSize: 22,
  },
});
