import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useTranslation } from "react-i18next";
import { ChristmasColors } from "../../config/christmas";

export type PostHolidayIdea = {
  key: "tree" | "decorating" | "gifts" | "party" | "snow";
  /** Existing PostRequest task type (English name from taskOptions). */
  taskType: string;
  /** Sub-task ids (from subTaskOptions) to pre-select. */
  subTaskIds?: string[];
  /** For "Other": use the translated label as the custom title (≤ 20 chars). */
  customTitle?: boolean;
};

/**
 * Each idea maps onto the app's existing task types (no new category in the
 * data), so filtering, default images and sub-tasks keep working.
 */
export const POST_HOLIDAY_IDEAS: PostHolidayIdea[] = [
  { key: "tree", taskType: "Moving", subTaskIds: ["move_7"] }, // Transport
  { key: "decorating", taskType: "Event Setup", subTaskIds: ["event_3"] }, // Decoration
  { key: "gifts", taskType: "Other", customTitle: true },
  { key: "party", taskType: "Cleaning" },
  { key: "snow", taskType: "Other", customTitle: true },
];

type Props = {
  activeKey: PostHolidayIdea["key"] | null;
  onSelect: (idea: PostHolidayIdea, label: string) => void;
  isDark: boolean;
};

/** "🎄 Holiday ideas" quick picks on Post Request (step 1, Christmas only). */
const ChristmasPostIdeasCard: React.FC<Props> = ({
  activeKey,
  onSelect,
  isDark,
}) => {
  const { t } = useTranslation();
  const c = isDark
    ? {
        bg: "rgba(255,255,255,0.04)",
        border: "rgba(255,255,255,0.18)",
        title: ChristmasColors.white,
        chipBg: "rgba(255,255,255,0.06)",
        chipBorder: "rgba(255,255,255,0.14)",
        chipText: ChristmasColors.onNavy,
        activeBg: ChristmasColors.gold,
        activeText: ChristmasColors.night,
      }
    : {
        bg: ChristmasColors.snow,
        border: "#C9CFEE",
        title: "#1E2235",
        chipBg: ChristmasColors.white,
        chipBorder: "#E3E7F1",
        chipText: "#1E2235",
        activeBg: ChristmasColors.navy,
        activeText: ChristmasColors.white,
      };

  return (
    <View
      style={[styles.card, { backgroundColor: c.bg, borderColor: c.border }]}
    >
      <Text style={[styles.title, { color: c.title }]}>
        🎄 {t("postRequest.xmas.title")}
      </Text>
      <View style={styles.chips}>
        {POST_HOLIDAY_IDEAS.map((idea) => {
          const label = t(`postRequest.xmas.${idea.key}`);
          const active = activeKey === idea.key;
          return (
            <TouchableOpacity
              key={idea.key}
              onPress={() => onSelect(idea, label)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.chip,
                active
                  ? { backgroundColor: c.activeBg, borderColor: c.activeBg }
                  : { backgroundColor: c.chipBg, borderColor: c.chipBorder },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? c.activeText : c.chipText },
                  active && styles.chipTextActive,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: RFPercentage(2.2),
    padding: RFPercentage(2),
    marginBottom: RFPercentage(2),
  },
  title: {
    fontSize: RFPercentage(2.1),
    fontFamily: "Poppins_600SemiBold",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: RFPercentage(1),
    marginTop: RFPercentage(1.4),
  },
  chip: {
    borderWidth: 1,
    borderRadius: RFPercentage(1.4),
    paddingHorizontal: RFPercentage(1.8),
    paddingVertical: RFPercentage(1),
  },
  chipText: {
    fontSize: RFPercentage(1.75),
    fontFamily: "Poppins_400Regular",
  },
  chipTextActive: { fontFamily: "Poppins_600SemiBold" },
});

export default ChristmasPostIdeasCard;
