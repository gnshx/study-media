import React from "react";
import { Linking, View, Button, Text } from "react-native";
import { ShareIntentProvider, useShareIntentContext } from "expo-share-intent";
function Inbox() {
  const { shareIntent, resetShareIntent } = useShareIntentContext();
  const url = (shareIntent?.webUrl || shareIntent?.text || "").match(
    /https?:\/\/[^\s]+/,
  )?.[0];
  const host = process.env.EXPO_PUBLIC_STUDY_URL;
  return (
    <View style={{ flex: 1, padding: 32, justifyContent: "center" }}>
      <Text>{url || "Share a web link to Study Share"}</Text>
      {url && host && (
        <Button
          title="Review in Study Media"
          onPress={async () => {
            await Linking.openURL(
              host + "/#capture=" + encodeURIComponent(url),
            );
            resetShareIntent();
          }}
        />
      )}
    </View>
  );
}
export default function App() {
  return (
    <ShareIntentProvider>
      <Inbox />
    </ShareIntentProvider>
  );
}
