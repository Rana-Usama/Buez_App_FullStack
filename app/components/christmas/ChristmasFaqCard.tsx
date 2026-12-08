import React, { useState } from "react";
import {
  LayoutAnimation,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslation } from "react-i18next";
import { useAppTheme } from "../../contexts/themeContext";
import { CHRISTMAS_YEARLY_DEAL, ChristmasColors } from "../../config/christmas";
import {
  formatPrice,
  getDealLastDayLabel,
  getUserCurrency,
  getYearlyDealView,
} from "./christmasPricing";

const QUESTIONS = ["1", "2", "3", "4", "5"] as const;

/**
 * FAQ: "Christmas offer" accordion card shown above the regular FAQ sections
 * while the Christmas Yearly deal runs. First question open by default.
 * (LayoutAnimation is enabled for Android by the FAQ screen.)
 */
const ChristmasFaqCard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { theme } = useAppTheme();
  const isDark = theme.mode === "dark";
  const [openKey, setOpenKey] = useState<string | null>("1");

  const currency = getUserCurrency();
  const { yearlyAmount } = getYearlyDealView(currency);
  const dealAmount =
    CHRISTMAS_YEARLY_DEAL.firstYearPrice[currency] ??
    CHRISTMAS_YEARLY_DEAL.firstYearPrice.USD;
  const params = {
    deal: formatPrice(dealAmount, currency),
    regular: formatPrice(yearlyAmount, currency),
    date: getDealLastDayLabel(i18n.language, "long"),
    menu: t("settings.txt14"),
  };

  const toggle = (key: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenKey((prev) => (prev === key ? null : key));
  };

  const accent = isDark ? ChristmasColors.berryOnDark : ChristmasColors.berry;
  const textColor = isDark ? ChristmasColors.white : ChristmasColors.night;
  const bodyColor = isDark ? ChristmasColors.onNavy : ChristmasColors.onSnow;
  const dividerColor = isDark ? "rgba(255,255,255,0.08)" : "#EEF0F5";

  return (
    <View
      style={[
        styles.card,
        {
          borderColor: isDark ? "rgba(242,119,124,0.35)" : "#E9B9BC",
          backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "#FFFFFF",
        },
      ]}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: isDark
              ? "rgba(242,119,124,0.12)"
              : "rgba(194,51,58,0.07)",
          },
        ]}
      >
        <Ionicons name="gift" size={RFPercentage(2.6)} color={accent} />
        <Text style={[styles.headerTitle, { color: textColor }]}>
          {t("faqs.xmas.title")}
        </Text>
        <Text style={[styles.until, { color: accent }]}>
          {t("faqs.xmas.until", {
            date: getDealLastDayLabel(i18n.language, "short"),
          }).toUpperCase()}
        </Text>
      </View>

      {QUESTIONS.map((key, index) => {
        const isOpen = openKey === key;
        return (
          <View
            key={key}
            style={[
              styles.item,
              index > 0 && {
                borderTopWidth: StyleSheet.hairlineWidth * 2,
                borderTopColor: dividerColor,
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => toggle(key)}
              style={styles.questionRow}
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
            >
              <Text style={[styles.question, { color: textColor }]}>
                {t(`faqs.xmas.q${key}`)}
              </Text>
              <Ionicons
                name={isOpen ? "remove" : "add"}
                size={RFPercentage(2.4)}
                color={bodyColor}
              />
            </TouchableOpacity>
            {isOpen && (
              <Text style={[styles.answer, { color: bodyColor }]}>
                {t(`faqs.xmas.a${key}`, params)}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
};

export default ChristmasFaqCard;

const styles = StyleSheet.create({
  card: {
    borderWidth: 1.5,
    borderRadius: 18,
    overflow: "hidden",
    marginBottom: RFPercentage(4),
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: RFPercentage(2),
    paddingVertical: RFPercentage(1.8),
  },
  headerTitle: {
    flex: 1,
    marginLeft: RFPercentage(1.2),
    fontSize: RFPercentage(2.1),
    fontFamily: "Poppins_600SemiBold",
  },
  until: {
    fontSize: RFPercentage(1.4),
    fontFamily: "Poppins_700Bold",
    letterSpacing: 0.4,
  },
  item: {
    paddingHorizontal: RFPercentage(2),
  },
  questionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: RFPercentage(2),
  },
  question: {
    flex: 1,
    marginRight: RFPercentage(1.5),
    fontSize: RFPercentage(1.85),
    fontFamily: "Poppins_600SemiBold",
  },
  answer: {
    marginTop: RFPercentage(-0.6),
    paddingBottom: RFPercentage(2),
    fontSize: RFPercentage(1.7),
    lineHeight: RFPercentage(2.5),
    fontFamily: "Poppins_400Regular",
  },
});
