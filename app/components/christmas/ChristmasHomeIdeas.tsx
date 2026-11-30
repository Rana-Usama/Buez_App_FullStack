import React from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useTranslation } from "react-i18next";
import { ChristmasColors } from "../../config/christmas";
import { FilterOption } from "../../types/home.types";
import { HOLIDAY_IDEAS, HolidayIdeaKey } from "./holidayIdeas";

const SIDE = RFPercentage(2.4);

type IdeasProps = {
  isDark: boolean;
  /** The idea currently filtering the request list (null = none). */
  activeIdea: HolidayIdeaKey | null;
  /** Tap toggles: same idea again → null (filter off). */
  onChangeIdea: (idea: HolidayIdeaKey | null) => void;
};

/**
 * "Holiday help ideas" heading + NEW pill + horizontal idea chips. Each chip
 * filters Home's nearby requests (see holidayIdeas.ts); tap again to clear.
 */
export const ChristmasHomeIdeas: React.FC<IdeasProps> = ({
  isDark,
  activeIdea,
  onChangeIdea,
}) => {
  const { t } = useTranslation();
  const c = palette(isDark);

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: c.title }]}>
          {t("home.xmas.ideasTitle")}
        </Text>
        <View
          style={[
            styles.newPill,
            isDark && { backgroundColor: ChristmasColors.pineTintDark },
          ]}
        >
          <Text
            style={[
              styles.newPillText,
              isDark && { color: ChristmasColors.pineOnDark },
            ]}
          >
            {t("home.xmas.new")}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={styles.row}
      >
        {HOLIDAY_IDEAS.map((idea) => {
          const active = activeIdea === idea.key;
          return (
            <TouchableOpacity
              key={idea.key}
              onPress={() => onChangeIdea(active ? null : idea.key)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.ideaChip,
                active
                  ? { backgroundColor: c.activeBg, borderColor: c.activeBg }
                  : { backgroundColor: c.chipBg, borderColor: c.chipBorder },
              ]}
            >
              <View
                style={[
                  styles.dot,
                  { backgroundColor: idea.dot },
                  active && styles.dotActive,
                ]}
              />
              <Text
                style={[
                  styles.ideaText,
                  { color: active ? c.activeText : c.title },
                  active && styles.categoryTextActive,
                ]}
              >
                {t(`home.xmas.${idea.key}`)}
              </Text>
              {active && (
                <Text style={[styles.clearX, { color: c.activeText }]}>×</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

type ChipsProps = {
  filters: FilterOption[];
  activeFilter: string;
  onFilterPress: (filter: string) => void;
  isDark: boolean;
};

/** Text-only category pills (Christmas look of FilterButtons; same props). */
export const ChristmasCategoryChips: React.FC<ChipsProps> = ({
  filters,
  activeFilter,
  onFilterPress,
  isDark,
}) => {
  const c = palette(isDark);

  return (
    <FlatList
      horizontal
      data={filters}
      keyExtractor={(item) => item.value}
      keyboardShouldPersistTaps="always"
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, styles.categoryRow]}
      style={styles.fullWidth}
      renderItem={({ item }) => {
        const active = activeFilter === item.label;
        return (
          <TouchableOpacity
            onPress={() => onFilterPress(item.label)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[
              styles.categoryChip,
              active
                ? { backgroundColor: c.activeBg, borderColor: c.activeBg }
                : { backgroundColor: c.chipBg, borderColor: c.chipBorder },
            ]}
          >
            <Text
              style={[
                styles.categoryText,
                { color: active ? c.activeText : c.muted },
                active && styles.categoryTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      }}
    />
  );
};

const palette = (isDark: boolean) =>
  isDark
    ? {
        title: ChristmasColors.white,
        muted: ChristmasColors.onNavy,
        chipBg: "rgba(255,255,255,0.06)",
        chipBorder: "rgba(255,255,255,0.12)",
        activeBg: ChristmasColors.gold,
        activeText: ChristmasColors.night,
      }
    : {
        title: "#1E2235",
        muted: "#64748B",
        chipBg: ChristmasColors.white,
        chipBorder: "#E3E7F1",
        activeBg: ChristmasColors.navy,
        activeText: ChristmasColors.white,
      };

const styles = StyleSheet.create({
  section: { alignSelf: "stretch", marginTop: RFPercentage(2.6) },
  fullWidth: { alignSelf: "stretch" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SIDE,
  },
  title: {
    fontSize: RFPercentage(2.2),
    fontFamily: "Poppins_600SemiBold",
  },
  newPill: {
    backgroundColor: ChristmasColors.pineTint,
    borderRadius: 999,
    paddingHorizontal: RFPercentage(1.3),
    paddingVertical: RFPercentage(0.35),
  },
  newPillText: {
    color: ChristmasColors.pine,
    fontSize: RFPercentage(1.4),
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  row: {
    paddingHorizontal: SIDE,
    gap: RFPercentage(1.2),
    marginTop: RFPercentage(1.5),
  },
  ideaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: RFPercentage(1),
    borderWidth: 1,
    borderRadius: RFPercentage(2.2),
    paddingHorizontal: RFPercentage(2),
    height: RFPercentage(6),
  },
  dot: {
    width: RFPercentage(1.2),
    height: RFPercentage(1.2),
    borderRadius: RFPercentage(0.6),
  },
  dotActive: { borderWidth: 1.5, borderColor: "rgba(255,255,255,0.9)" },
  clearX: {
    fontSize: RFPercentage(2.2),
    lineHeight: RFPercentage(2.6),
    marginLeft: RFPercentage(0.2),
  },
  ideaText: {
    fontSize: RFPercentage(1.85),
    fontFamily: "Poppins_400Regular",
  },
  categoryRow: { marginTop: RFPercentage(2) },
  categoryChip: {
    borderWidth: 1,
    borderRadius: RFPercentage(1.6),
    paddingHorizontal: RFPercentage(2.4),
    height: RFPercentage(5.4),
    alignItems: "center",
    justifyContent: "center",
  },
  categoryText: {
    fontSize: RFPercentage(1.8),
    fontFamily: "Poppins_400Regular",
  },
  categoryTextActive: { fontFamily: "Poppins_600SemiBold" },
});
