import { Stack } from 'expo-router';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="sleep" />
      <Stack.Screen name="morning-workout" />
      <Stack.Screen name="activities" />
      <Stack.Screen name="habits" />
      <Stack.Screen name="gym" />
    </Stack>
  );
}
