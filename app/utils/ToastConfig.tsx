import React from "react";
import { Text, View, StyleSheet, Dimensions, Platform, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useAppTheme } from "../contexts/themeContext";
import Colors from "../config/Colors";
import { ToastConfig, ToastConfigParams } from "react-native-toast-message";

const { width } = Dimensions.get("window");

const baseToastStyle = {
  borderLeftWidth: RFPercentage(1.5),
  paddingHorizontal: RFPercentage(2),
  paddingVertical: RFPercentage(2),
  borderRadius: RFPercentage(1),
  marginHorizontal: RFPercentage(2),
  width: width * 0.85,
  marginTop: Platform.OS === "ios" ? RFPercentage(3) : RFPercentage(1),
};

type ThemedToastProps = {
  type: "success" | "error" | "info";
  text1?: string;
  text2?: string;
};

const ThemedToast = ({ type, text1, text2 }: ThemedToastProps) => {
  const { theme } = useAppTheme();

  const backgroundColor = theme.white;
  const borderLeftColor =
    type === "success"
      ? theme.primary
      : type === "error"
      ? "#dc3545"
      : "#17a2b8";

  return (
    <View
      style={[
        baseToastStyle,
        {
          backgroundColor,
          borderLeftColor,
          borderBottomWidth: 1,
          borderBottomColor: theme.lightWhite,
          borderRightWidth: 1,
          borderRightColor: theme.lightWhite,
          borderTopWidth: 1,
          borderTopColor: theme.lightWhite,
        },
      ]}
    >
      {text1 && <Text style={[styles.text1, { color: theme.heading }]}>{text1}</Text>}
      {text2 && <Text style={[styles.text2, { color: theme.darkGrey }]}>{text2}</Text>}
    </View>
  );
};

/** Tappable toast with an action pill (referral rewards). */
const RewardToast = ({
  text1,
  text2,
  actionLabel,
  onPress,
}: {
  text1?: string;
  text2?: string;
  actionLabel?: string;
  onPress?: () => void;
}) => {
  const { theme } = useAppTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        baseToastStyle,
        styles.rewardRow,
        { backgroundColor: theme.white, borderLeftColor: Colors.gold, borderColor: theme.lightWhite },
      ]}
    >
      <View style={styles.rewardIcon}>
        <Ionicons name="rocket" size={RFPercentage(2.4)} color={Colors.primary} />
      </View>
      <View style={styles.rewardText}>
        {!!text1 && <Text style={[styles.text1, { color: theme.heading }]}>{text1}</Text>}
        {!!text2 && <Text style={[styles.text2, { color: theme.darkGrey }]}>{text2}</Text>}
      </View>
      {!!actionLabel && (
        <View style={styles.rewardAction}>
          <Text style={styles.rewardActionText}>{actionLabel}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

// ✅ Properly typed ToastConfig
export const toastConfig: ToastConfig = {
  success: (params: ToastConfigParams<any>) => (
    <ThemedToast type="success" text1={params.text1} text2={params.text2} />
  ),
  error: (params: ToastConfigParams<any>) => (
    <ThemedToast type="error" text1={params.text1} text2={params.text2} />
  ),
  info: (params: ToastConfigParams<any>) => (
    <ThemedToast type="info" text1={params.text1} text2={params.text2} />
  ),
  reward: (params: ToastConfigParams<{ actionLabel?: string }>) => (
    <RewardToast
      text1={params.text1}
      text2={params.text2}
      actionLabel={params.props?.actionLabel}
      onPress={params.onPress}
    />
  ),
};

const styles = StyleSheet.create({
  text1: {
    fontFamily: "Poppins_500Medium",
    fontSize: RFPercentage(1.7),
  },
  text2: {
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.5),
  },
  rewardRow: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    gap: RFPercentage(1.2),
  },
  rewardIcon: {
    width: RFPercentage(4.4),
    height: RFPercentage(4.4),
    borderRadius: RFPercentage(2.2),
    backgroundColor: Colors.rewardGoldTint,
    alignItems: "center",
    justifyContent: "center",
  },
  rewardText: { flex: 1 },
  rewardAction: {
    backgroundColor: Colors.primary,
    borderRadius: RFPercentage(100),
    paddingHorizontal: RFPercentage(1.3),
    paddingVertical: RFPercentage(0.7),
  },
  rewardActionText: {
    color: Colors.white,
    fontFamily: "Poppins_600SemiBold",
    fontSize: RFPercentage(1.45),
  },
});
