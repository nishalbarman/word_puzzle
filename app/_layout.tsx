import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { store } from "@/store/store-index";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Provider } from "react-redux";

export const unstable_settings = {
  anchor: "(game)",
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Provider store={store}>
        <GestureHandlerRootView>
          <Stack>
            <Stack.Screen
              name="(game)/word-connect/[level]"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="modal"
              options={{ presentation: "modal", title: "Modal" }}
            />
          </Stack>
          <StatusBar style="auto" />
        </GestureHandlerRootView>
      </Provider>
    </ThemeProvider>
  );
}
