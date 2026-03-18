import { Tabs } from 'expo-router';
import { FontAwesome5, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#FF69B4', headerTitleAlign: 'center' }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'יומן',
          tabBarIcon: ({ color }) => <FontAwesome5 name="calendar-alt" color={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="clients"
        options={{
          title: 'לקוחות',
          tabBarIcon: ({ color }) => <Ionicons name="people" color={color} size={28} />,
        }}
      />
      <Tabs.Screen
        name="maaserot"
        options={{
          title: 'מעשרות וכספים',
          tabBarIcon: ({ color }) => <MaterialCommunityIcons name="calculator" color={color} size={28} />,
        }}
      />
    </Tabs>
  );
}
