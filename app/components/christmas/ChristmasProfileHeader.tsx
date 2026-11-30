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
import { Image as ExpoImage } from "expo-image";
import Ionicons from "@expo/vector-icons/Ionicons";
import Feather from "@expo/vector-icons/Feather";
import Svg, { Path, Polygon } from "react-native-svg";
import { ChristmasColors } from "../../config/christmas";
import AvatarInitials from "../common/DefaultAvatars";
import SnowfallOverlay from "./SnowfallOverlay";
import SantaHat from "./SantaHat";

type Props = {
  title: string;
  name: string;
  profileImage?: string;
  /** Rank label (e.g. "Buezer"); hidden when null. */
  rankLabel?: string | null;
  /** Extra pills after the rank pill (e.g. the FounderBadge pill). */
  pills?: React.ReactNode;
  /** Page background under the header (the snow hill takes this colour). */
  pageBg: string;
  isDark: boolean;
  onBack: () => void;
  onEdit: () => void;
};

const AVATAR = RFPercentage(12);
const RING = 4;
const HILL_H = RFPercentage(7);

/** Pine tree (same shape family as SnowyGround), 40 × 52 viewBox. */
const Pine: React.FC<{ size: number; star?: boolean }> = ({ size, star }) => (
  <Svg width={size} height={size * 1.3} viewBox="0 0 40 52">
    <Polygon
      points="20,6 31,24 26,24 38,46 2,46 14,24 9,24"
      fill={ChristmasColors.pine}
    />
    {star && (
      <Polygon
        points="20,0 21.8,4.2 26,4.4 22.7,7.1 23.8,11 20,8.8 16.2,11 17.3,7.1 14,4.4 18.2,4.2"
        fill={ChristmasColors.gold}
      />
    )}
  </Svg>
);

/**
 * Christmas header for the Profile screen: night sky with falling snow and
 * pine trees, a snow hill rising into the page, back / title / edit, and
 * the avatar sitting on the hill with name + pills underneath.
 */
const ChristmasProfileHeader: React.FC<Props> = ({
  title,
  name,
  profileImage,
  rankLabel,
  pills,
  pageBg,
  isDark,
  onBack,
  onEdit,
}) => {
  const insets = useSafeAreaInsets();
  const { width, height: screenHeight } = useWindowDimensions();
  const bandHeight = insets.top + RFPercentage(22);
  const treeSize = RFPercentage(6.5);

  return (
    <View>
      <View style={[styles.band, { height: bandHeight }]}>
        {/* Falling snow, clipped to the band */}
        <View
          pointerEvents="none"
          style={[styles.snow, { width, height: screenHeight }]}
        >
          <SnowfallOverlay background="dark" />
        </View>

        {/* Trees standing on the hill's edges */}
        <View
          pointerEvents="none"
          style={[styles.treeLeft, { bottom: HILL_H * 0.42 }]}
        >
          <Pine size={treeSize} star />
        </View>
        <View
          pointerEvents="none"
          style={[styles.treeRight, { bottom: HILL_H * 0.42 }]}
        >
          <Pine size={treeSize * 0.85} />
        </View>

        {/* Snow hill = page background rising into the band */}
        <Svg
          width={width}
          height={HILL_H + 1}
          viewBox={`0 0 ${width} ${HILL_H + 1}`}
          style={styles.hill}
          pointerEvents="none"
        >
          <Path
            d={`M0 ${HILL_H + 1} L0 ${HILL_H * 0.55} Q${width / 2} ${-HILL_H * 0.45} ${width} ${HILL_H * 0.55} L${width} ${HILL_H + 1} Z`}
            fill={pageBg}
          />
        </Svg>

        {/* Top bar */}
        <View
          style={[styles.topBar, { marginTop: insets.top + RFPercentage(1) }]}
        >
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={styles.iconButton}
          >
            <Ionicons
              name="chevron-back"
              size={RFPercentage(2.6)}
              color="white"
            />
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <TouchableOpacity
            onPress={onEdit}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            style={styles.iconButton}
          >
            <Feather name="edit-2" size={RFPercentage(2.1)} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Avatar on the hill */}
      <View style={styles.identity}>
        <View>
          <TouchableOpacity
            onPress={onEdit}
            activeOpacity={0.85}
            style={[styles.avatarRing, { backgroundColor: pageBg }]}
          >
            {profileImage ? (
              <ExpoImage
                source={{ uri: profileImage }}
                style={styles.avatar}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={200}
              />
            ) : (
              <AvatarInitials
                name={name}
                bgColor={ChristmasColors.navy}
                textColor={ChristmasColors.white}
                style={styles.avatar}
                textStyle={styles.avatarText}
              />
            )}
          </TouchableOpacity>
          <SantaHat avatarSize={AVATAR + RING * 2} />
        </View>

        <Text
          style={[
            styles.name,
            { color: isDark ? ChristmasColors.white : "#1E2235" },
          ]}
          numberOfLines={1}
        >
          {name}
        </Text>

        <View style={styles.pills}>
          {!!rankLabel && (
            <View
              style={[
                styles.rankPill,
                isDark && { backgroundColor: "rgba(255,255,255,0.10)" },
              ]}
            >
              <Text
                style={[
                  styles.rankText,
                  isDark && { color: ChristmasColors.onNavy },
                ]}
              >
                {rankLabel}
              </Text>
            </View>
          )}
          {pills}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  band: {
    backgroundColor: ChristmasColors.night,
    overflow: "hidden",
  },
  snow: { position: "absolute", top: 0, left: 0 },
  treeLeft: { position: "absolute", left: RFPercentage(2.2) },
  treeRight: { position: "absolute", right: RFPercentage(3) },
  // 1px below the band edge so no dark hairline shows under the hill.
  hill: { position: "absolute", bottom: -1, left: 0 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: RFPercentage(2.4),
  },
  iconButton: {
    width: RFPercentage(5.4),
    height: RFPercentage(5.4),
    borderRadius: RFPercentage(1.6),
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    textAlign: "center",
    color: ChristmasColors.white,
    fontSize: RFPercentage(2.3),
    fontFamily: "Poppins_600SemiBold",
  },
  identity: {
    alignItems: "center",
    marginTop: -(AVATAR / 2 + RING + HILL_H * 0.35),
  },
  avatarRing: {
    padding: RING,
    borderRadius: AVATAR,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
  },
  avatarText: {
    fontSize: RFPercentage(3.8),
    lineHeight: RFPercentage(5.2),
  },
  name: {
    marginTop: RFPercentage(1.2),
    fontSize: RFPercentage(2.5),
    fontFamily: "Poppins_600SemiBold",
    paddingHorizontal: RFPercentage(3),
  },
  pills: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: RFPercentage(0.8),
    marginTop: RFPercentage(0.8),
  },
  rankPill: {
    backgroundColor: "rgba(37,50,117,0.10)",
    borderRadius: 999,
    paddingHorizontal: RFPercentage(1.4),
    paddingVertical: RFPercentage(0.4),
  },
  rankText: {
    color: ChristmasColors.navy,
    fontSize: RFPercentage(1.35),
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
});

export default ChristmasProfileHeader;
