import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useTranslation } from "react-i18next";
import { getTaskTypeLabel } from "../../utils/taskLabels";
import Toast from "react-native-toast-message";
import Colors from "../../config/Colors";
import { useAppTheme } from "../../contexts/themeContext";
import { getMyReuqests } from "../../services/Post.service";
import {
  boostPost,
  ReferralError,
  referralErrorKey,
} from "../../services/Referral.service";
import { getBoostedUntilMs, formatBoostEnd } from "./boost";

interface BoostPostPickerProps {
  visible: boolean;
  credits: number;
  onClose: () => void;
  /** New credit balance after a successful boost. */
  onBoosted: (credits: number) => void;
}

type ActivePost = {
  id: string;
  taskType?: string;
  customTaskTitle?: string;
  description?: string;
  boostedUntil?: unknown;
};

/** Pick one of your active posts and spend a Boost credit on it. */
const BoostPostPicker: React.FC<BoostPostPickerProps> = ({
  visible,
  credits,
  onClose,
  onBoosted,
}) => {
  const { t, i18n } = useTranslation();
  const { theme } = useAppTheme();
  const isDark = theme.mode === "dark";
  const [posts, setPosts] = useState<ActivePost[]>([]);
  const [loading, setLoading] = useState(false);
  const [boostingId, setBoostingId] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const { tasksArray } = await getMyReuqests("Active", null, 30);
      setPosts((tasksArray as ActivePost[]) || []);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) loadPosts();
  }, [visible, loadPosts]);

  const handleBoost = async (post: ActivePost) => {
    if (boostingId || credits < 1) return;
    setBoostingId(post.id);
    try {
      const result = await boostPost(post.id);
      Toast.show({
        type: "success",
        text1: t("referral.boost.successTitle"),
        text2: t("referral.boost.successBody", {
          time: formatBoostEnd(new Date(result.boostedUntil), i18n.language),
        }),
      });
      onBoosted(result.boostCredits);
      onClose();
    } catch (e) {
      Toast.show({
        type: "error",
        text1: t("referral.boost.failedTitle"),
        text2: t(referralErrorKey(e instanceof ReferralError ? e.code : "unknown")),
      });
    } finally {
      setBoostingId(null);
    }
  };

  const renderItem = ({ item }: { item: ActivePost }) => {
    const boostedUntil = getBoostedUntilMs(item);
    const isBoosted = boostedUntil > Date.now();
    const title = item.customTaskTitle ||
      getTaskTypeLabel(item.taskType) ||
      t("referral.boost.untitled");
    return (
      <View style={[styles.row, { borderColor: theme.border }]}>
        <View style={styles.rowText}>
          <Text style={[styles.rowTitle, { color: theme.heading }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={[styles.rowSub, { color: theme.darkGrey2 }]} numberOfLines={1}>
            {isBoosted
              ? t("referral.boost.boostedUntil", {
                  time: formatBoostEnd(new Date(boostedUntil), i18n.language),
                })
              : item.description || ""}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => handleBoost(item)}
          disabled={!!boostingId}
          style={[styles.boostBtn, { backgroundColor: isDark ? Colors.gold : Colors.primary }]}
        >
          {boostingId === item.id ? (
            <ActivityIndicator size="small" color={isDark ? Colors.primary : Colors.white} />
          ) : (
            <Text style={[styles.boostBtnText, { color: isDark ? Colors.primary : Colors.white }]}>
              {isBoosted ? t("referral.boost.extend") : t("referral.boost.boost")}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: isDark ? theme.cartsBackground : Colors.white }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.heading }]}>{t("referral.boost.pickTitle")}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={RFPercentage(2.8)} color={theme.darkGrey} />
            </TouchableOpacity>
          </View>
          <Text style={[styles.sub, { color: theme.darkGrey2 }]}>
            {t("referral.boost.pickBody", { count: credits })}
          </Text>

          {loading ? (
            <ActivityIndicator style={styles.loader} color={theme.primary2} />
          ) : (
            <FlatList
              data={posts}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              style={styles.list}
              ListEmptyComponent={
                <Text style={[styles.empty, { color: theme.darkGrey2 }]}>
                  {t("referral.boost.noPosts")}
                </Text>
              }
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: RFPercentage(3),
    borderTopRightRadius: RFPercentage(3),
    padding: RFPercentage(2.5),
    paddingBottom: RFPercentage(5),
    maxHeight: "75%",
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontFamily: "Poppins_600SemiBold", fontSize: RFPercentage(2.3) },
  sub: { fontFamily: "Poppins_400Regular", fontSize: RFPercentage(1.7), marginTop: RFPercentage(0.6) },
  loader: { marginVertical: RFPercentage(5) },
  list: { marginTop: RFPercentage(1.5) },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: RFPercentage(1.5),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, marginRight: RFPercentage(1.5) },
  rowTitle: { fontFamily: "Poppins_500Medium", fontSize: RFPercentage(1.9) },
  rowSub: { fontFamily: "Poppins_400Regular", fontSize: RFPercentage(1.55), marginTop: 2 },
  boostBtn: {
    minWidth: RFPercentage(10),
    paddingHorizontal: RFPercentage(1.6),
    paddingVertical: RFPercentage(0.9),
    borderRadius: RFPercentage(100),
    alignItems: "center",
  },
  boostBtnText: { fontFamily: "Poppins_600SemiBold", fontSize: RFPercentage(1.6) },
  empty: {
    fontFamily: "Poppins_400Regular",
    fontSize: RFPercentage(1.8),
    textAlign: "center",
    marginVertical: RFPercentage(4),
  },
});

export default BoostPostPicker;
