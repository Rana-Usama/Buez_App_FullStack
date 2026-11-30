import React from "react";
import {
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RFPercentage } from "react-native-responsive-fontsize";
import Svg, { Circle, Polygon } from "react-native-svg";
import { ChristmasColors } from "../../config/christmas";
import AvatarInitials from "../common/DefaultAvatars";
import ChristmasLights from "./ChristmasLights";
import SnowfallOverlay from "./SnowfallOverlay";

type Props = {
  /** Drawer width (the header and lights are sized to it). */
  width: number;
  name: string;
  profileImage?: string;
  /** Gold line under the name, e.g. "Monthly plan". */
  planLabel: string;
};

const AVATAR = RFPercentage(7.4);

/**
 * Christmas header for the side drawer: navy band with hanging lights,
 * falling snow and a decorated tree, avatar + name + plan on the left.
 */
const ChristmasDrawerHeader: React.FC<Props> = ({
  width,
  name,
  profileImage,
  planLabel,
}) => {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const treeW = RFPercentage(8);

  return (
    <View style={[styles.band, { paddingTop: insets.top + RFPercentage(4.5) }]}>
      <View
        pointerEvents="none"
        style={[styles.snow, { width, height: screenHeight }]}
      >
        <SnowfallOverlay background="dark" />
      </View>

      <ChristmasLights top={insets.top} width={width} />

      {/* Decorated tree, cut off by the band's bottom edge */}
      <View
        pointerEvents="none"
        style={[styles.tree, { right: RFPercentage(2) }]}
      >
        <Svg width={treeW} height={treeW * 1.25} viewBox="0 0 40 50">
          <Polygon
            points="20,7 31,24 26,24 38,46 2,46 14,24 9,24"
            fill={ChristmasColors.pine}
          />
          <Polygon
            points="20,0 21.8,4.2 26,4.4 22.7,7.1 23.8,11 20,8.8 16.2,11 17.3,7.1 14,4.4 18.2,4.2"
            fill={ChristmasColors.gold}
          />
          <Circle cx={15} cy={30} r={1.8} fill={ChristmasColors.berry} />
          <Circle cx={25} cy={35} r={1.8} fill={ChristmasColors.gold} />
          <Circle cx={18} cy={41} r={1.8} fill="#E06BB0" />
        </Svg>
      </View>

      <View style={styles.row}>
        <View style={styles.avatarRing}>
          {profileImage ? (
            <Image source={{ uri: profileImage }} style={styles.avatar} />
          ) : (
            <AvatarInitials
              name={name}
              bgColor="#4A5AB0"
              textColor={ChristmasColors.white}
              style={styles.avatar}
              textStyle={styles.avatarText}
            />
          )}
        </View>
        <View style={styles.texts}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.plan} numberOfLines={1}>
            {planLabel}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  band: {
    backgroundColor: ChristmasColors.navy,
    paddingHorizontal: RFPercentage(2.4),
    paddingBottom: RFPercentage(3),
    overflow: "hidden",
    marginBottom: RFPercentage(2),
  },
  snow: { position: "absolute", top: 0, left: 0 },
  tree: { position: "absolute", bottom: -RFPercentage(1.5) },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: RFPercentage(8),
  },
  avatarRing: {
    borderWidth: 3,
    borderColor: ChristmasColors.white,
    borderRadius: AVATAR,
    padding: 0,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
  },
  avatarText: {
    fontSize: RFPercentage(2.6),
    lineHeight: RFPercentage(3.6),
  },
  texts: { flex: 1, marginLeft: RFPercentage(1.6) },
  name: {
    color: ChristmasColors.white,
    fontSize: RFPercentage(2.2),
    fontFamily: "Poppins_600SemiBold",
  },
  plan: {
    marginTop: RFPercentage(0.2),
    color: ChristmasColors.gold,
    fontSize: RFPercentage(1.7),
    fontFamily: "Poppins_500Medium",
  },
});

export default ChristmasDrawerHeader;
