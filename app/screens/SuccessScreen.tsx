import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Feather from "@expo/vector-icons/Feather";
import Colors from "../config/Colors";
import { useTranslation } from "react-i18next";
import { getTaskTypeLabel } from "../utils/taskLabels";
import { useAppTheme } from "../contexts/themeContext";
import { useShareJob } from "../job-sharing/useShareJob";
import BoostTile, { useShowBoostTile } from "../components/referral/BoostTile";
import { RouteProp, useRoute } from "@react-navigation/native";

/**
 * Params this screen is navigated with. `useRoute()` otherwise types
 * `route.params` as `object`, which has no known properties.
 */
type SuccessScreenRoute = RouteProp<
  {
    SuccessScreen: {
      /** The task that was just posted or edited (used for sharing). */
      taskData?: any;
      /** True when arriving from an edit rather than a new post. */
      isEdit?: boolean;
    };
  },
  "SuccessScreen"
>;

function SuccessScreen({ navigation }) {
  const { t } = useTranslation();
  const { theme } = useAppTheme();
  const isDark = theme.mode === "dark";
  const route = useRoute<SuccessScreenRoute>();
  const taskData = route.params?.taskData || null;
  const isEdit = route.params?.isEdit === true;

  const numberOfWorkers = taskData?.numberOfWorkers || 1;
  const isBulkRequest = taskData?.isBulkRequest === true || numberOfWorkers > 1;

  const { shareJob, isSharing } = useShareJob();
  const showBoost = useShowBoostTile() && !isEdit && !!taskData?.id;

  const handleShare = () => {
    if (!taskData?.id || isSharing) return;
    shareJob({
      jobId: taskData.id,
      jobTitle: getTaskTypeLabel(taskData.taskType) || t("share.newTask"),
      jobDescription: taskData.description || "",
      companyName: "Buez",
    });
  };

  const steps = [
    t("successScreen.v2.step1"),
    isBulkRequest
      ? t("successScreen.v2.step2Bulk", { count: numberOfWorkers })
      : t("successScreen.v2.step2"),
    t("successScreen.v2.step3"),
  ];

  return (
    <LinearGradient
      colors={isDark ? [Colors.blackSolid, Colors.blackSolid] : [Colors.primary, Colors.success2]}
      start={{ x: 1, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.container}
    >
      <StatusBar backgroundColor="transparent" barStyle="light-content" translucent />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.checkRing}>
          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={RFPercentage(5)} color={Colors.primary} />
          </View>
        </View>
        <Text style={styles.title}>
          {isEdit ? t("successScreen.editedTitle") : t("successScreen.v2.title")}
        </Text>
        <Text style={styles.subtitle}>
          {isEdit
            ? t("successScreen.editedSubtitle")
            : isBulkRequest
              ? t("successScreen.v2.subtitleBulk", { count: numberOfWorkers })
              : t("successScreen.v2.subtitle")}
        </Text>

        {/* Get helpers faster: Share (+ Boost when the user has a credit) */}
        <View style={[styles.section, isDark && styles.sectionDark]}>
          <Text style={styles.sectionTitle}>{t("successScreen.v2.growTitle")}</Text>
          <View style={styles.tiles}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleShare}
              disabled={isSharing || !taskData?.id}
              style={[styles.tile, showBoost ? styles.tileHalf : styles.tileWide]}
            >
              <View style={styles.tileIcon}>
                {isSharing ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Feather name="share-2" size={RFPercentage(2.4)} color={Colors.white} />
                )}
              </View>
              <View style={showBoost ? styles.tileTextCenter : styles.tileTextLeft}>
                <Text style={styles.tileLabel}>{t("successScreen.v2.share")}</Text>
                <Text
                  style={[styles.tileCaption, !showBoost && styles.tileCaptionLeft]}
                  numberOfLines={2}
                >
                  {t("successScreen.v2.shareCaption")}
                </Text>
              </View>
            </TouchableOpacity>

            {showBoost && <BoostTile postId={taskData.id} />}
          </View>
        </View>

        {/* What happens next */}
        {!isEdit && (
          <View style={styles.next}>
            <Text style={styles.nextTitle}>{t("successScreen.v2.nextTitle")}</Text>
            {steps.map((step, index) => (
              <View key={index} style={styles.stepRow}>
                <View style={styles.stepRail}>
                  <View style={styles.stepDot}>
                    <Text style={styles.stepNum}>{index + 1}</Text>
                  </View>
                  {index < steps.length - 1 && <View style={styles.stepLine} />}
                </View>
                <Text style={styles.stepText}>{step}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Actions */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.primaryButton, { backgroundColor: isDark ? Colors.primary : Colors.white }]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate("TabNavigator")}
        >
          <Text
            numberOfLines={1}
            style={[styles.primaryButtonText, { color: isDark ? Colors.white : Colors.primary }]}
          >
            {t("successScreen.txt2")}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.secondaryButton, { borderColor: isDark ? Colors.darkGrey : Colors.white }]}
          activeOpacity={0.8}
          onPress={() =>
            navigation.navigate("MainApp", {
              screen: "MainTabs",
              params: { screen: t("bottomTab.txt1") },
            })
          }
        >
          <Text
            numberOfLines={1}
            style={[styles.secondaryButtonText, { color: isDark ? Colors.darkGrey : Colors.white }]}
          >
            {t("successScreen.txt12")}
          </Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: RFPercentage(2.5) },
  scroll: { flex: 1 },
  scrollContent: {
    paddingTop: Platform.OS === "android" ? RFPercentage(8) : RFPercentage(10),
    paddingBottom: RFPercentage(2),
  },

  checkRing: {
    alignSelf: "center",
    width: RFPercentage(11),
    height: RFPercentage(11),
    borderRadius: RFPercentage(5.5),
    backgroundColor: Colors.whiteAlpha10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: RFPercentage(2.2),
  },
  checkCircle: {
    width: RFPercentage(8),
    height: RFPercentage(8),
    borderRadius: RFPercentage(4),
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: Colors.white,
    fontSize: RFPercentage(2.7),
    fontFamily: "Poppins_600SemiBold",
    textAlign: "center",
  },
  subtitle: {
    color: Colors.whiteAlpha90,
    fontSize: RFPercentage(1.65),
    fontFamily: "Poppins_400Regular",
    lineHeight: RFPercentage(2.5),
    textAlign: "center",
    marginTop: RFPercentage(0.6),
    marginHorizontal: RFPercentage(2),
  },

  section: {
    marginTop: RFPercentage(3.5),
    padding: RFPercentage(1.6),
    borderRadius: RFPercentage(2.2),
    backgroundColor: Colors.whiteAlpha10,
  },
  sectionDark: { backgroundColor: "rgba(255,255,255,0.06)" },
  sectionTitle: {
    color: Colors.white,
    fontSize: RFPercentage(1.75),
    fontFamily: "Poppins_600SemiBold",
    marginBottom: RFPercentage(1.2),
    marginLeft: RFPercentage(0.4),
  },
  tiles: { flexDirection: "row", gap: RFPercentage(1.2) },
  tile: {
    borderRadius: RFPercentage(1.8),
    backgroundColor: Colors.categoryBadgeBg,
    borderWidth: 1,
    borderColor: Colors.backBtnBg,
  },
  tileHalf: {
    flex: 1,
    alignItems: "center",
    paddingVertical: RFPercentage(1.8),
    paddingHorizontal: RFPercentage(1),
  },
  tileWide: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: RFPercentage(1.6),
    gap: RFPercentage(1.4),
  },
  tileIcon: {
    width: RFPercentage(5.2),
    height: RFPercentage(5.2),
    borderRadius: RFPercentage(2.6),
    backgroundColor: Colors.backBtnBg,
    alignItems: "center",
    justifyContent: "center",
  },
  tileTextCenter: { alignItems: "center", marginTop: RFPercentage(1) },
  tileTextLeft: { flex: 1 },
  tileLabel: { color: Colors.white, fontFamily: "Poppins_600SemiBold", fontSize: RFPercentage(1.75) },
  tileCaption: {
    color: Colors.whiteAlpha90,
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.35),
    textAlign: "center",
    marginTop: 2,
  },
  tileCaptionLeft: { textAlign: "left" },

  next: { marginTop: RFPercentage(3.5), paddingHorizontal: RFPercentage(0.6) },
  nextTitle: {
    color: Colors.whiteAlpha90,
    fontSize: RFPercentage(1.4),
    fontFamily: "Poppins_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: RFPercentage(1.6),
  },
  stepRow: { flexDirection: "row" },
  stepRail: { alignItems: "center", marginRight: RFPercentage(1.6) },
  stepDot: {
    width: RFPercentage(3.2),
    height: RFPercentage(3.2),
    borderRadius: RFPercentage(1.6),
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNum: { color: Colors.primary, fontFamily: "Poppins_600SemiBold", fontSize: RFPercentage(1.5) },
  stepLine: {
    width: 2,
    flex: 1,
    minHeight: RFPercentage(2),
    backgroundColor: Colors.backBtnBg,
    marginVertical: 4,
  },
  stepText: {
    flex: 1,
    color: Colors.white,
    fontFamily: "Poppins_500Medium",
    fontSize: RFPercentage(1.65),
    lineHeight: RFPercentage(2.4),
    paddingTop: RFPercentage(0.35),
    paddingBottom: RFPercentage(2),
  },

  buttonContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: RFPercentage(1),
    paddingBottom: RFPercentage(3),
  },
  primaryButton: {
    width: "40%",
    height: RFPercentage(6),
    justifyContent: "center",
    alignItems: "center",
    borderRadius: RFPercentage(2),
    shadowColor: Colors.blackSolid,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  primaryButtonText: { fontSize: RFPercentage(1.8), fontFamily: "Poppins_600SemiBold" },
  secondaryButton: {
    flex: 1,
    height: RFPercentage(6),
    justifyContent: "center",
    alignItems: "center",
    borderRadius: RFPercentage(2),
    borderWidth: RFPercentage(0.15),
    backgroundColor: "transparent",
  },
  secondaryButtonText: { fontSize: RFPercentage(1.7), fontFamily: "Poppins_500Medium" },
});

export default SuccessScreen;
