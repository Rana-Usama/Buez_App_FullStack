import React, { useCallback, useEffect, useState } from "react";
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import Colors from "../config/Colors";
import { useAppTheme } from "../contexts/themeContext";
import { isClarityEnabled } from "./clarity";
import { useAnalyticsConsent } from "./consent";

// iOS can't present a Modal while another one (the language picker) is still dismissing.
const SHOW_DELAY_MS = 600;

const AnalyticsConsentModal = ({ blocked }: { blocked: boolean }) => {
  const { consent, loaded, setConsent } = useAnalyticsConsent();
  const [visible, setVisible] = useState(false);
  const enabled = isClarityEnabled();
  const needsAnswer = enabled && loaded && consent === null && !blocked;

  useEffect(() => {
    if (!needsAnswer) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [needsAnswer]);

  const answer = useCallback(
    (granted: boolean) => {
      setVisible(false);
      setConsent(granted ? "granted" : "denied");
    },
    [setConsent],
  );

  if (!enabled) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <SafeAreaProvider>
        <ConsentSheet onAnswer={answer} />
      </SafeAreaProvider>
    </Modal>
  );
};

const ConsentSheet = ({ onAnswer }: { onAnswer: (granted: boolean) => void }) => {
  const { t } = useTranslation();
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isDark = theme.mode === "dark";

  const bottomPadding = Math.max(
    insets.bottom + RFPercentage(2),
    Platform.OS === "ios" ? RFPercentage(5) : RFPercentage(3),
  );

  return (
    <View style={styles.overlay}>
      <View
        style={[
          styles.sheet,
          { backgroundColor: isDark ? Colors.black4 : Colors.white, paddingBottom: bottomPadding },
        ]}
      >
        <View style={styles.handle} />

        <View style={styles.header}>
          <View style={styles.iconWrap}>
            <Ionicons name="analytics-outline" size={RFPercentage(3)} color={Colors.primary} />
          </View>
          <Text style={[styles.title, { color: theme.heading }]}>
            {t("analyticsConsent.title")}
          </Text>
          <Text style={[styles.body, { color: theme.lightGrey }]}>
            {t("analyticsConsent.body")}
          </Text>
          <Text style={[styles.note, { color: theme.lightGrey }]}>
            {t("analyticsConsent.note")}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.allowButton}
          onPress={() => onAnswer(true)}
        >
          <Text style={styles.allowText}>{t("analyticsConsent.allow")}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.denyButton}
          onPress={() => onAnswer(false)}
        >
          <Text style={styles.denyText}>{t("analyticsConsent.deny")}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlayDark,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: RFPercentage(3),
    borderTopRightRadius: RFPercentage(3),
    paddingHorizontal: RFPercentage(2.5),
    paddingTop: RFPercentage(1.5),
  },
  handle: {
    width: RFPercentage(5),
    height: RFPercentage(0.6),
    backgroundColor: "#E0E0E0",
    borderRadius: RFPercentage(1),
    alignSelf: "center",
    marginBottom: RFPercentage(2),
  },
  header: {
    alignItems: "center",
    marginBottom: RFPercentage(2.5),
  },
  iconWrap: {
    width: RFPercentage(7),
    height: RFPercentage(7),
    borderRadius: RFPercentage(3.5),
    backgroundColor: Colors.primary + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: RFPercentage(1.5),
  },
  title: {
    fontSize: RFPercentage(2.4),
    fontFamily: "Poppins_600SemiBold",
    marginBottom: RFPercentage(1),
    textAlign: "center",
  },
  body: {
    fontSize: RFPercentage(1.6),
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    lineHeight: RFPercentage(2.4),
  },
  note: {
    fontSize: RFPercentage(1.4),
    fontFamily: "Poppins_400Regular",
    textAlign: "center",
    marginTop: RFPercentage(1),
  },
  allowButton: {
    backgroundColor: Colors.primary,
    borderRadius: RFPercentage(2),
    height: RFPercentage(6.5),
    justifyContent: "center",
    alignItems: "center",
  },
  allowText: {
    color: Colors.white,
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_600SemiBold",
  },
  denyButton: {
    borderRadius: RFPercentage(2),
    borderWidth: 1.5,
    borderColor: Colors.primary,
    height: RFPercentage(6.5),
    justifyContent: "center",
    alignItems: "center",
    marginTop: RFPercentage(1.2),
  },
  denyText: {
    color: Colors.primary,
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_600SemiBold",
  },
});

export default AnalyticsConsentModal;
