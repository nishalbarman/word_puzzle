import { Redirect } from "expo-router";

export default function Index() {
  // Launch Word Connect level 1 on app start
  return <Redirect href="/(game)/word-connect/1" />;
}
