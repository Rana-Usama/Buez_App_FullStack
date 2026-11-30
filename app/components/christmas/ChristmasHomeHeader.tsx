import React from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  DrawerActions,
  NavigationProp,
  ParamListBase,
  useNavigation,
} from "@react-navigation/native";
import { ChristmasColors } from "../../config/christmas";
import { useNotifications } from "../../contexts/notification.context";
import SnowfallOverlay from "./SnowfallOverlay";
import ChristmasLights, { getLightsStrandHeight } from "./ChristmasLights";

type Props = {
  title: string;
  subtitle: string;
  /** Rendered at the bottom of the band (Home passes its search field). */
  children?: React.ReactNode;
};

/**
 * Christmas header for Home: navy band with rounded bottom corners, hanging
 * lights, falling snow, drawer + notifications buttons (same actions as Nav).
 */
const ChristmasHomeHeader: React.FC<Props> = ({
  title,
  subtitle,
  children,
}) => {
  const insets = useSafeAreaInsets();
  const { width, height: screenHeight } = useWindowDimensions();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const { unreadCount } = useNotifications();
  const lightsHeight = getLightsStrandHeight(width);

  return (
    <View
      style={[styles.band, { paddingTop: insets.top + lightsHeight * 0.9 }]}
    >
      {/* Falling snow, sized to the screen and clipped to the band */}
      <View
        pointerEvents="none"
        style={[styles.snow, { width, height: screenHeight }]}
      >
        <SnowfallOverlay background="dark" />
      </View>

      <ChristmasLights top={insets.top} />

      <View style={styles.row}>
        <TouchableOpacity
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Menu"
          style={styles.iconButton}
        >
          <Ionicons name="menu" size={RFPercentage(2.8)} color="white" />
        </TouchableOpacity>

        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate("Notifications")}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          style={styles.iconButton}
        >
          <Ionicons
            name="notifications-outline"
            size={RFPercentage(2.6)}
            color="white"
          />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 9 ? "9+" : unreadCount}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {!!children && <View style={styles.searchSlot}>{children}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  band: {
    backgroundColor: ChristmasColors.navy,
    borderBottomLeftRadius: RFPercentage(3),
    borderBottomRightRadius: RFPercentage(3),
    paddingHorizontal: RFPercentage(2.4),
    paddingBottom: RFPercentage(2.4),
    overflow: "hidden",
  },
  snow: { position: "absolute", top: 0, left: 0 },
  lights: { position: "absolute", left: 0, right: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  iconButton: {
    width: RFPercentage(5.6),
    height: RFPercentage(5.6),
    borderRadius: RFPercentage(1.6),
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  titleBlock: {
    flex: 1,
    alignItems: "center",
    marginHorizontal: RFPercentage(1),
  },
  title: {
    color: ChristmasColors.white,
    fontSize: RFPercentage(2.6),
    fontFamily: "Poppins_600SemiBold",
  },
  subtitle: {
    color: ChristmasColors.gold,
    fontSize: RFPercentage(1.6),
    fontFamily: "Poppins_500Medium",
  },
  badge: {
    position: "absolute",
    top: RFPercentage(0.6),
    right: RFPercentage(0.6),
    minWidth: RFPercentage(1.8),
    height: RFPercentage(1.8),
    paddingHorizontal: 3,
    borderRadius: RFPercentage(1),
    backgroundColor: "#FF4757",
    borderWidth: 1.5,
    borderColor: ChristmasColors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "white",
    fontSize: RFPercentage(1),
    fontFamily: "Poppins_600SemiBold",
  },
  searchSlot: {
    marginTop: RFPercentage(2.2),
    alignItems: "center",
  },
});

export default ChristmasHomeHeader;
