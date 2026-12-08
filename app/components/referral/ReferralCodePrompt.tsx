import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useTranslation } from "react-i18next";
import Toast from "react-native-toast-message";
import Colors from "../../config/Colors";
import { useAppTheme } from "../../contexts/themeContext";
import MyAppButton from "../common/MyAppButton";
import {
  applyReferralCode,
  ReferralError,
  referralErrorKey,
} from "../../services/Referral.service";
import { normalizeReferralCode, REFERRAL_CODE_PATTERN } from "../../config/referral";

interface ReferralCodePromptProps {
  visible: boolean;
  /** Called after Skip, close, or a successful apply. */
  onClose: () => void;
  onApplied?: () => void;
}

/** "Have a referral code?" — asked once to new accounts, also opened from the rewards screen. */
const ReferralCodePrompt: React.FC<ReferralCodePromptProps> = ({
  visible,
  onClose,
  onApplied,
}) => {
  const { t } = useTranslation();
  const { theme } = useAppTheme();
  const isDark = theme.mode === "dark";
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setCode("");
      setError(null);
    }
  }, [visible]);

  const normalized = normalizeReferralCode(code);
  const canSubmit = REFERRAL_CODE_PATTERN.test(normalized) && !submitting;

  const handleApply = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      await applyReferralCode(normalized);
      Toast.show({
        type: "success",
        text1: t("referral.toast.appliedTitle"),
        text2: t("referral.toast.appliedBody"),
      });
      onApplied?.();
      onClose();
    } catch (e) {
      setError(t(referralErrorKey(e instanceof ReferralError ? e.code : "unknown")));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.card, { backgroundColor: isDark ? theme.cartsBackground : Colors.white }]}>
          <TouchableOpacity style={styles.close} onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={RFPercentage(2.8)} color={theme.darkGrey} />
          </TouchableOpacity>

          <View style={[styles.iconWrap, { backgroundColor: isDark ? Colors.primary2Alpha20 : Colors.primaryAlpha10 }]}>
            <Ionicons name="gift-outline" size={RFPercentage(3.6)} color={isDark ? theme.primary2 : Colors.primary} />
          </View>

          <Text style={[styles.title, { color: theme.heading }]}>{t("referral.prompt.title")}</Text>
          <Text style={[styles.body, { color: theme.darkGrey2 }]}>{t("referral.prompt.body")}</Text>

          <TextInput
            value={code}
            onChangeText={(text) => {
              setCode(text.toUpperCase());
              setError(null);
            }}
            placeholder={t("referral.prompt.placeholder")}
            placeholderTextColor={theme.inputFieldPlaceholder}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={12}
            returnKeyType="done"
            onSubmitEditing={handleApply}
            style={[
              styles.input,
              {
                color: theme.heading,
                backgroundColor: theme.inputFieldBackgroundColor,
                borderColor: error ? theme.red : theme.inputFieldBorder,
              },
            ]}
          />
          {!!error && <Text style={[styles.error, { color: theme.red }]}>{error}</Text>}

          <MyAppButton
            title={t("referral.prompt.apply")}
            onPress={handleApply}
            loading={submitting}
            disabled={!canSubmit}
            marginTop={RFPercentage(2)}
          />
          <TouchableOpacity onPress={onClose} style={styles.skip} disabled={submitting}>
            <Text style={[styles.skipText, { color: theme.darkGrey }]}>{t("referral.prompt.skip")}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    paddingHorizontal: RFPercentage(2.5),
  },
  card: {
    borderRadius: RFPercentage(2.5),
    padding: RFPercentage(2.8),
    alignItems: "center",
  },
  close: { position: "absolute", top: RFPercentage(1.6), right: RFPercentage(1.6) },
  iconWrap: {
    width: RFPercentage(7.5),
    height: RFPercentage(7.5),
    borderRadius: RFPercentage(3.75),
    alignItems: "center",
    justifyContent: "center",
    marginBottom: RFPercentage(1.6),
  },
  title: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: RFPercentage(2.4),
    textAlign: "center",
  },
  body: {
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.75),
    textAlign: "center",
    marginTop: RFPercentage(0.8),
    lineHeight: RFPercentage(2.6),
  },
  input: {
    alignSelf: "stretch",
    marginTop: RFPercentage(2.2),
    borderWidth: 1,
    borderRadius: RFPercentage(1.6),
    paddingVertical: RFPercentage(1.5),
    paddingHorizontal: RFPercentage(2),
    fontFamily: "Poppins_600SemiBold",
    fontSize: RFPercentage(2.2),
    letterSpacing: 3,
    textAlign: "center",
  },
  error: {
    alignSelf: "stretch",
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.6),
    marginTop: RFPercentage(0.8),
    textAlign: "center",
  },
  skip: { marginTop: RFPercentage(1.6), padding: RFPercentage(0.6) },
  skipText: { fontFamily: "Poppins_500Medium", fontSize: RFPercentage(1.8) },
});

export default ReferralCodePrompt;
