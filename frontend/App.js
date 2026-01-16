// App.js
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Ionicons from "@expo/vector-icons/Ionicons";

// Screens
import OnboardingScreen from "./screens/OnboardingScreen";
import LoginScreen from "./screens/LoginScreen";
import RegisterScreen from "./screens/RegisterScreen";
import HomeScreen from "./screens/HomeScreen";
import EventDetailScreen from "./screens/EventDetailScreen";
import MyTicketsScreen from "./screens/MyTicketsScreen";
import ProfileScreen from "./screens/ProfileScreen";
import ChangePasswordScreen from "./screens/ChangePasswordScreen";
import TicketGroupDetailScreen from "./screens/TicketGroupDetailScreen";
import TicketQrScreen from "./screens/TicketQrScreen";
import CheckoutScreen from "./screens/CheckoutScreen";
import AdminEventsScreen from "./screens/AdminEventsScreen";
import EventFormScreen from "./screens/EventFormScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function AppTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#693668",
        tabBarInactiveTintColor: "#888",
        tabBarStyle: {
          borderTopWidth: 0,
          elevation: 4,
        },
        tabBarIcon: ({ color, size }) => {
          let iconName = "home-outline";

          if (route.name === "HomeTab") iconName = "home-outline";
          if (route.name === "MyTicketsTab") iconName = "ticket-outline";
          if (route.name === "ProfileTab") iconName = "person-outline";

          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{ title: "Inicio", tabBarLabel: "Inicio" }}
      />
      <Tab.Screen
        name="MyTicketsTab"
        component={MyTicketsScreen}
        options={{ title: "Mis entradas", tabBarLabel: "Entradas" }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: "Perfil", tabBarLabel: "Perfil" }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Onboarding">
        {/* Público */}
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ title: "" }}
        />
        <Stack.Screen
          name="Register"
          component={RegisterScreen}
          options={{ title: "Registro" }}
        />

        {/* Tabs privadas */}
        <Stack.Screen
          name="AppTabs"
          component={AppTabs}
          options={{ headerShown: false }}
        />

        {/* Detalle de evento (reserva) */}
        <Stack.Screen
          name="EventDetail"
          component={EventDetailScreen}
          options={{ title: "Detalle del evento" }}
        />

        {/* Detalle de entradas por evento */}
        <Stack.Screen
          name="TicketGroupDetail"
          component={TicketGroupDetailScreen}
          options={{ title: "Detalle de entradas" }}
        />

        {/* QR de ticket */}
        <Stack.Screen
          name="TicketQr"
          component={TicketQrScreen}
          options={{ title: "QR de entrada" }}
        />

        {/* Cambio contraseña */}
        <Stack.Screen
          name="ChangePassword"
          component={ChangePasswordScreen}
          options={{ title: "Cambiar contraseña" }}
        />
        <Stack.Screen
          name="Checkout"
          component={CheckoutScreen}
          options={{ title: "Pago" }}
        />
        <Stack.Screen
          name="AdminEvents"
          component={AdminEventsScreen}
          options={{ title: "Gestionar eventos" }}
        />

        <Stack.Screen
          name="EventForm"
          component={EventFormScreen}
          options={{ title: "Evento" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}