import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Keyboard,
  BackHandler,
  Platform,
  ViewStyle,
} from "react-native";
import {
  createBottomTabNavigator,
  BottomTabBarProps,
} from "@react-navigation/bottom-tabs";
import {
  createDrawerNavigator,
  DrawerContentComponentProps,
  DrawerContentScrollView,
} from "@react-navigation/drawer";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUnreadMessages } from "../contexts/unread-messages.context";
import { Ionicons } from "@expo/vector-icons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { deleteCurrentUser } from "../services/Auth.service";
import * as SecureStore from "expo-secure-store";
import Colors from "../config/Colors";
import { Icons } from "../config/theme";
import { useTranslation } from "react-i18next";
import { useAppTheme } from "../contexts/themeContext";
import Home from "../screens/Home";
import MyRequests from "../screens/MyRequests";
import PostRequest from "../screens/PostRequest";
import PostDashboard from "../screens/PostDashboard";
import Messages from "../screens/Messages";
import Settings from "../screens/Settings";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useUser } from "../contexts/user.context";
import { FIREBASE_AUTH, FIREBASE_DB } from "../../firebaseConfig";
import {
  deleteAppleAccount,
  deleteGoogleAccount,
  removeCredentials,
} from "../services/Auth.service";
import { updateDoc, doc, deleteField } from "firebase/firestore";
import Toast from "react-native-toast-message";
import ConfirmationModal from "../components/common/ConfirmationModal";
import { getActiveDeletionBlockers } from "../services/AccountDeletion.service";
import DeviceInfo from "react-native-device-info";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import AvatarInitials from "../components/common/DefaultAvatars";
import { getAvatarColors } from "../config/avatarColors";
import { clearUserIdentity } from "../observability/identity";
import { trackEvent } from "../observability/events";
import {
  ChristmasColors,
  isChristmasCampaignActive,
  isChristmasYearlyDealActive,
} from "../config/christmas";
import ChristmasDrawerHeader from "../components/christmas/ChristmasDrawerHeader";
import { DrawerPanelContext } from "../components/christmas/useDrawerAwareLottie";
import { isFounderActive } from "../services/Founder.service";
import { isChristmasYearlyPlan } from "../config/christmas";
import { PAYMENTS_API_URL } from "../config/api";

const DRAWER_WIDTH = RFPercentage(38);
// Horizontal padding @react-navigation/drawer v7 puts on DrawerContentScrollView.
const DRAWER_CONTENT_SPACING = 12;

const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

// Custom Drawer Content with Icons and Custom Styling
const CustomDrawerContent = (props: any) => {
  const { theme } = useAppTheme();
  const { t } = useTranslation();
  const { userData: user } = useUser();
  const navigation = useNavigation<any>();
  const currentPlan =
    user?.planType || user?.subscription?.planInterval || "free";
  const isYearlyPlan = currentPlan === "yearly";
  // Christmas Yearly is its own plan, separate from "yearly".
  const isChristmasYearly = isChristmasYearlyPlan(user);
  const isMonthlyPlan = currentPlan === "monthly";
  const freePlan = user?.planType === "free";
  const isChristmas = isChristmasCampaignActive();
  // Christmas header: gold plan line under the name.
  const planLabel = isChristmasYearly
    ? t("founderIntro.xmas.yearlyDealTitle")
    : isYearlyPlan
      ? t("drawer.xmas.yearlyPlan")
      : isMonthlyPlan
        ? t("drawer.xmas.monthlyPlan")
        : isFounderActive(user)
          ? t("drawer.xmas.founderPlan")
          : t("drawer.xmas.freePlan");
  // "Christmas deal" pill on Upgrade Plan while the yearly deal runs.
  const showDealPill = isChristmas && isChristmasYearlyDealActive();
  const [provider, setProvider] = useState<string | null>(null);

  const [isLogoutModalVisible, setIsLogoutModalVisible] = useState(false);
  const [isDeleteAccountModalVisible, setIsDeleteAccountModalVisible] =
    useState(false);
  // Blocks account deletion when the user has active responsibilities.
  // `kind` drives the CTA: "owner" → jump to My Requests (their active
  // tasks), "helper" → jump to Accepted Tasks (their confirmed assignments).
  const [deleteBlockedModal, setDeleteBlockedModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
    kind: "owner" | "helper" | null;
  }>({ visible: false, title: "", message: "", kind: null });
  const [isLoading, setIsLoading] = useState(false);
  const [appVersion, setAppVersion] = useState("");
  const [buildNumber, setBuildNumber] = useState("");

  useEffect(() => {
    const user = FIREBASE_AUTH.currentUser;
    if (user && user.providerData.length > 0) {
      setProvider(user.providerData[0].providerId);
    }
  }, []);

  useEffect(() => {
    // Fetch version & build number dynamically
    const fetchVersionInfo = async () => {
      const version = DeviceInfo.getVersion();
      const build = DeviceInfo.getBuildNumber();
      setAppVersion(version);
      setBuildNumber(build);
    };

    fetchVersionInfo();
  }, []);

  const drawerItems = [
    {
      label: t("profile.txt1"),
      icon: "person-outline",
      iconType: "ionicons",
      route: "Profile",
    },
    {
      label: t("profile.txt3"),
      icon: "star-outline",
      iconType: "ionicons",
      route: "Reviews",
    },
    {
      label: t("profile.txt4"),
      icon: "check-circle-outline",
      iconType: "material",
      route: "CompletedTasks",
    },
    {
      label: t("profile.txt5"),
      icon: "briefcase-outline",
      iconType: "ionicons",
      route: "AcceptedTasks",
    },
    {
      label: t("referral.menu"),
      icon: "gift-outline",
      iconType: "ionicons",
      route: "Referral",
    },

    ...(isMonthlyPlan
      ? [
          {
            label: t("settings.txt14"),
            icon: "diamond-outline",
            iconType: "ionicons",
            route: "UpgradePlan",
          },
        ]
      : []),
    ...((isMonthlyPlan || isYearlyPlan || isChristmasYearly) && !freePlan
      ? [
          {
            label: t("settings.txt1"),
            icon: "close-circle-outline",
            iconType: "ionicons",
            route: "CancelSubscription",
          },
        ]
      : []),
    {
      label: t("settings.txt7"),
      icon: "trash-outline",
      iconType: "ionicons",
      route: "TermsAndConditions",
      isDestructive: true,
      onPress: () => setIsDeleteAccountModalVisible(true),
    },
    {
      label: t("settings.txt6"),
      icon: "log-out-outline",
      iconType: "ionicons",
      route: "Logout",
      isDestructive: true,
      onPress: () => setIsLogoutModalVisible(true),
    },
  ];

  // Get the current active route
  const activeRoute = props.state?.routeNames[props.state?.index] || "MainTabs";

  const handleItemPress = (item: any) => {
    props.navigation.closeDrawer();
    if (item.onPress) {
      item.onPress();
    } else if (item.route) {
      setTimeout(() => {
        props.navigation.navigate(item.route);
      }, 300);
    }
  };

  const cancelUserSubscription = async () => {
    if (!user?.subscriptionId) return false;

    try {
      const res = await fetch(
        `${PAYMENTS_API_URL}/api/cancel-subscription`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subscriptionId: user.subscriptionId,
            planType: currentPlan || "monthly",
          }),
        },
      );
      const result = await res.json();
      if (result.success) {
        console.log("Subscription canceled successfully");
        return true;
      }
      return false;
    } catch (err) {
      console.log("Error canceling subscription:", err);
      return false;
    }
  };

  const handleLogout = async () => {
    try {
      setIsLoading(true);
      const currentUser = FIREBASE_AUTH.currentUser;
      if (currentUser) {
        await updateDoc(doc(FIREBASE_DB, "users", currentUser.uid), {
          token: deleteField(),
        });
      }
      await removeCredentials();
      await SecureStore.setItemAsync("loggedOut", "true");
      trackEvent("logout");
      clearUserIdentity();
      setIsLogoutModalVisible(false);
      navigation.navigate("Login");
    } catch (error) {
      console.log("Error logging out and removing token:", error);
      Toast.show({
        type: "error",
        text1: t("settings.logoutFailed") || "Logout failed",
        text2: t("settings.tryAgain") || "Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setIsLoading(true);
      const uid = FIREBASE_AUTH.currentUser?.uid;
      if (uid) {
        const blockers = await getActiveDeletionBlockers(uid);
        if (blockers.ownsActiveTasks || blockers.isConfirmedHelper) {
          let title: string;
          let message: string;
          const kind: "owner" | "helper" = blockers.ownsActiveTasks
            ? "owner"
            : "helper";

          if (blockers.ownsActiveTasks) {
            const hasFuture = blockers.futureOwnedCount > 0;
            const hasPast = blockers.pastOwnedCount > 0;

            if (hasFuture && hasPast) {
              title = t("settings.deleteBlocked.ownerBothTitle");
              message = t("settings.deleteBlocked.ownerBothMessage", {
                futurePart: t("settings.deleteBlocked.futureTaskCount", {
                  count: blockers.futureOwnedCount,
                }),
                pastPart: t("settings.deleteBlocked.pastTaskCount", {
                  count: blockers.pastOwnedCount,
                }),
              });
            } else if (hasPast) {
              title = t("settings.deleteBlocked.ownerPastTitle");
              message = t("settings.deleteBlocked.ownerPastMessage", {
                count: blockers.pastOwnedCount,
              });
            } else {
              // Future-only (or unscheduled, defaulted to future) — existing
              // message, unchanged.
              title = t("settings.deleteBlocked.ownerTitle");
              message = t("settings.deleteBlocked.ownerMessage", {
                count: blockers.futureOwnedCount,
              });
            }
          } else {
            title = t("settings.deleteBlocked.helperTitle");
            message = t("settings.deleteBlocked.helperMessage", {
              count: blockers.confirmedHelperCount,
            });
          }

          setIsDeleteAccountModalVisible(false);
          setDeleteBlockedModal({ visible: true, title, message, kind });
          setIsLoading(false);
          return;
        }
      }

      const password2 = await SecureStore.getItemAsync("password2");
      await cancelUserSubscription();
      if (provider === "apple.com") {
        await deleteAppleAccount();
      } else if (provider === "google.com") {
        await deleteGoogleAccount();
      } else {
        await deleteCurrentUser(password2);
      }

      await removeCredentials();
      await SecureStore.deleteItemAsync("appLanguage");
      await SecureStore.deleteItemAsync("password2");
      trackEvent("account_deleted");
      clearUserIdentity();
      setIsDeleteAccountModalVisible(false);
      navigation.navigate("OnBoarding");
    } catch (error: any) {
      console.log("Error deleting account:", error.message || error);
      Toast.show({
        type: "error",
        text1: t("settings.deleteFailed") || "Delete Failed",
        text2: t("settings.tryAgain") || "Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteBlockedCta = () => {
    const kind = deleteBlockedModal.kind;
    setDeleteBlockedModal((prev) => ({ ...prev, visible: false }));

    if (kind === "owner") {
      navigation.navigate("TabNavigator", {
        screen: "MainTabs",
        params: {
          screen: `${t("bottomTab.txt1")}`,
        },
      });
    } else if (kind === "helper") {
      navigation.navigate("AcceptedTasks");
    }
  };

  const renderIcon = (icon: string, iconType: string, color: string) => {
    if (iconType === "material") {
      return (
        <MaterialCommunityIcons
          name={icon as any}
          size={RFPercentage(2.5)}
          color={color}
        />
      );
    } else {
      // Default to Ionicons
      return (
        <Ionicons name={icon as any} size={RFPercentage(2.5)} color={color} />
      );
    }
  };

  return (
    <DrawerPanelContext.Provider value={true}>
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={[
          styles.drawerContentScrollViewContentContainer,
          // Christmas band runs under the status bar (it pads itself).
          isChristmas && { paddingTop: 0 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Gradient Background Base */}
        <LinearGradient
          colors={[theme.white, theme.white]}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />

        {isChristmas && (
          // DrawerContentScrollView pads its content 12pt left/right (drawer
          // v7 SPACING); pull the band back out so it spans the full width.
          <View style={styles.christmasHeaderBleed}>
            <ChristmasDrawerHeader
              width={DRAWER_WIDTH}
              name={user?.userName || t("common.guestUser")}
              profileImage={user?.profileImage}
              planLabel={planLabel}
            />
          </View>
        )}

        {/* Drawer Header with Glass Effect */}
        {!isChristmas && (
          <View style={[styles.drawerHeader, styles.view]}>
            <View style={styles.headerContent}>
              {/* Avatar with Glass Border */}
              <View style={styles.avatarWrapper}>
                {user?.profileImage ? (
                  <>
                    <BlurView
                      intensity={40}
                      tint="light"
                      style={styles.avatarGlassBorder}
                    >
                      <Image
                        source={
                          user?.profileImage
                            ? { uri: user?.profileImage }
                            : Icons.dp
                        }
                        style={styles.userImage}
                      />
                    </BlurView>
                  </>
                ) : (
                  <AvatarInitials
                    name={user?.userName}
                    style={styles.userImage}
                    textStyle={styles.avatarInitialsText}
                  />
                )}
              </View>

              <Text
                style={[
                  styles.userName,
                  {
                    color:
                      theme.mode === "dark" ? Colors.darkGrey : Colors.primary,
                  },
                ]}
              >
                {user?.userName || t("common.guestUser")}
              </Text>
              <Text style={[styles.userEmail, { color: theme.heading }]}>
                {user?.email || "guest@example.com"}
              </Text>
            </View>
          </View>
        )}

        {/* Drawer Items */}
        <View style={styles.drawerItemsContainer}>
          {drawerItems.map((item, index) => {
            const isActive = activeRoute === item.route;
            const itemColor = item.isDestructive
              ? Colors.red
              : isActive
                ? "white"
                : theme.heading;

            return (
              <TouchableOpacity
                key={index}
                style={[styles.drawerItem]}
                onPress={() => handleItemPress(item)}
                activeOpacity={0.8}
              >
                {isActive ? (
                  <BlurView
                    intensity={60}
                    tint="light"
                    style={[styles.activeItemGlass, styles.blurView]}
                  >
                    <LinearGradient
                      colors={
                        theme.mode === "dark"
                          ? ["rgba(49, 53, 72, 0.4)", "rgba(88, 91, 105, 0.2)"]
                          : [Colors.primary2Alpha40, Colors.primary2Alpha20]
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.activeItemGradient}
                    >
                      <View style={styles.iconContainer}>
                        {renderIcon(item.icon, item.iconType, itemColor)}
                      </View>
                      <View style={styles.drawerLabelRow}>
                        <Text
                          style={[
                            styles.drawerItemText,
                            styles.drawerLabelText,
                            {
                              color: itemColor,
                              fontFamily: "Poppins_600SemiBold",
                            },
                          ]}
                        >
                          {item.label}
                        </Text>
                        {showDealPill && item.route === "UpgradePlan" && (
                          <View style={styles.dealPill}>
                            <Text style={styles.dealPillText}>
                              {t("drawer.xmas.dealPill")}
                            </Text>
                          </View>
                        )}
                      </View>
                      <View style={[styles.activeIndicator, styles.view2]} />
                    </LinearGradient>
                  </BlurView>
                ) : (
                  <View
                    style={[
                      styles.inactiveItemContainer,
                      {
                        backgroundColor:
                          theme.mode === "dark"
                            ? "rgba(87, 89, 109, 0.34)"
                            : "rgba(214, 214, 214, 0.17)",
                      },
                    ]}
                  >
                    <View style={styles.iconContainer}>
                      {renderIcon(item.icon, item.iconType, itemColor)}
                    </View>
                    <View style={styles.drawerLabelRow}>
                      <Text
                        style={[
                          styles.drawerItemText,
                          styles.drawerLabelText,
                          {
                            color: itemColor,
                            fontFamily: "Poppins_500Medium",
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                      {showDealPill && item.route === "UpgradePlan" && (
                        <View style={styles.dealPill}>
                          <Text style={styles.dealPillText}>
                            {t("drawer.xmas.dealPill")}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Drawer Footer with Glass Effect */}
        <View style={[styles.drawerFooter]}>
          <BlurView
            intensity={20}
            style={[
              styles.footerGlass,
              {
                backgroundColor:
                  theme.mode === "dark"
                    ? "rgba(28, 30, 48, 0.13)"
                    : "rgba(206, 206, 206, 0.17)",
              },
            ]}
          >
            <Text style={[styles.versionText, { color: theme.heading }]}>
              {t("common.version")} {appVersion}
            </Text>
            <Text style={[styles.copyrightText, { color: theme.heading }]}>
              © {new Date().getFullYear()} {t("common.rights")}
            </Text>
          </BlurView>
        </View>
      </DrawerContentScrollView>
      <View>
        <ConfirmationModal
          isVisible={isLogoutModalVisible}
          loading={isLoading}
          onClose={() => setIsLogoutModalVisible(false)}
          onConfirm={handleLogout}
          title={t("settings.txt11") || "Logout"}
          theme={theme}
          t={t}
          message={false}
        />
      </View>
      <View>
        <ConfirmationModal
          isVisible={isDeleteAccountModalVisible}
          loading={isLoading}
          onClose={() => setIsDeleteAccountModalVisible(false)}
          onConfirm={handleDeleteAccount}
          title={t("settings.txt10") || "Delete Account"}
          theme={theme}
          t={t}
          message={false}
        />
      </View>
      <View>
        <ConfirmationModal
          isVisible={deleteBlockedModal.visible}
          loading={false}
          onClose={() =>
            setDeleteBlockedModal((prev) => ({ ...prev, visible: false }))
          }
          onConfirm={handleDeleteBlockedCta}
          confirmText={
            deleteBlockedModal.kind === "owner"
              ? t("settings.deleteBlocked.ownerCta")
              : deleteBlockedModal.kind === "helper"
                ? t("settings.deleteBlocked.helperCta")
                : undefined
          }
          title={deleteBlockedModal.title}
          message={deleteBlockedModal.message}
          type="warning"
          theme={theme}
          t={t}
          hideCancel
        />
      </View>
    </DrawerPanelContext.Provider>
  );
};

// Opening/closing the drawer changes the drawer's navigation state (its
// history), which re-renders the panel on every toggle — right as the slide
// starts. Nothing in the panel depends on that history (only the focused
// route index), so skip those re-renders. Context-driven updates (user,
// theme, language) still re-render it as before.
const MemoizedDrawerContent = React.memo(
  CustomDrawerContent,
  (prev: DrawerContentComponentProps, next: DrawerContentComponentProps) =>
    prev.navigation === next.navigation &&
    prev.state?.index === next.state?.index &&
    prev.state?.routeNames === next.state?.routeNames,
);

const renderDrawerContent = (props: DrawerContentComponentProps) => (
  <MemoizedDrawerContent {...props} />
);

// Create a Drawer Navigator that wraps the Tab Navigator
function DrawerNavigator() {
  return (
    <Drawer.Navigator
      // v7 types require `id`. Inert at runtime — only ever used as a lookup
      // key by navigation.getParent(id), which nothing in the app calls.
      id="RootDrawer"
      drawerContent={renderDrawerContent}
      screenOptions={{
        headerShown: false,
        drawerStyle: {
          backgroundColor: "white",
          width: DRAWER_WIDTH,
        },
        drawerType: "front",
        swipeEnabled: true,
        overlayColor: Colors.overlayDark,
        drawerStatusBarAnimation: "slide",
      }}
    >
      <Drawer.Screen
        name="MainTabs"
        component={MainTabNavigator}
        options={{
          drawerLabel: () => null,
          title: "",
        }}
      />
    </Drawer.Navigator>
  );
}

// Your existing Tab Navigator component
function MainTabNavigator() {
  const { t } = useTranslation();
  const { theme } = useAppTheme();

  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      id={undefined}
      initialRouteName={`${t("bottomTab.txt3")}`}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tab.Screen name={`${t("bottomTab.txt1")}`} component={MyRequests} />
      <Tab.Screen name={`${t("bottomTab.txt2")}`} component={PostDashboard} />
      <Tab.Screen name={`${t("bottomTab.txt3")}`} component={Home} />
      <Tab.Screen name={`${t("bottomTab.txt4")}`} component={Messages} />
      <Tab.Screen name={`${t("bottomTab.txt5")}`} component={Settings} />
    </Tab.Navigator>
  );
}

// Your existing CustomTabBar component
const CustomTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { theme } = useAppTheme();
  const { totalUnreadCount } = useUnreadMessages();

  useEffect(() => {
    // Device back navigation is disabled app-wide. Swallow the hardware back
    // press here too so it never triggers goBack on the tab navigator.
    const backAction = () => true;
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction,
    );
    return () => backHandler.remove();
  }, []);

  return (
    <View
      style={[
        styles.tabBarContainer,
        {
          // Expand the bar's total height by the safe-area inset and pad the
          // content up so the tabs sit above Android gesture / nav buttons.
          height: RFPercentage(10) + insets.bottom,
          paddingBottom: insets.bottom,
          backgroundColor: theme.detailsBorder,
        },
      ]}
    >
      <View style={styles.labelContainer}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label =
            options.tabBarLabel !== undefined
              ? options.tabBarLabel
              : route.name;
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
            } as any);

            // `emit` is called with an `as any` payload above, so the returned
            // event widens and loses `defaultPrevented`; read it through a
            // narrow shape rather than re-typing the emit (which would change
            // whether the event is preventable at runtime).
            if (
              !isFocused &&
              !(event as { defaultPrevented?: boolean }).defaultPrevented
            ) {
              navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              activeOpacity={0.8}
              key={index}
              onPress={onPress}
              // `activeTab` only sets fontWeight, which a View ignores — a
              // pre-existing no-op kept as-is so nothing changes visually.
              style={[
                styles.tabButton,
                isFocused && (styles.activeTab as unknown as ViewStyle),
              ]}
            >
              {route.name === `${t("bottomTab.txt3")}` ? (
                <View style={styles.view3}>
                  <Image
                    source={
                      isFocused
                        ? Icons.homeActive
                        : theme.mode === "dark"
                          ? Icons.dark_tab
                          : Icons.homeInActive
                    }
                    style={styles.middle}
                    resizeMode="contain"
                  />
                </View>
              ) : route.name === `${t("bottomTab.txt1")}` ? (
                <View>
                  <Image
                    source={isFocused ? Icons.myRequestsActive : Icons.order}
                    style={styles.imgStyle}
                    resizeMode="contain"
                  />
                </View>
              ) : route.name === `${t("bottomTab.txt2")}` ? (
                <Image
                  source={isFocused ? Icons.activePostRequest : Icons.setting}
                  style={styles.imgStyle}
                  resizeMode="contain"
                />
              ) : route.name === `${t("bottomTab.txt4")}` ? (
                <View style={{}}>
                  <Image
                    source={isFocused ? Icons.activeMessages : Icons.vehicle}
                    style={styles.imgStyle}
                    resizeMode="contain"
                  />
                  {totalUnreadCount > 0 && (
                    <View
                      style={[
                        styles.count,
                        totalUnreadCount > 9 && {
                          paddingHorizontal: RFPercentage(0.5),
                          minWidth: RFPercentage(2.8),
                        },
                      ]}
                    >
                      <Text style={styles.text}>
                        {totalUnreadCount > 9 ? "9+" : totalUnreadCount}
                      </Text>
                    </View>
                  )}
                </View>
              ) : (
                <Image
                  source={isFocused ? Icons.settingsActive : Icons.profile}
                  style={styles.imgStyle}
                  resizeMode="contain"
                />
              )}
              <Text
                style={{
                  color: isFocused ? Colors.primary : theme.detailsText,
                  fontSize: RFPercentage(1.4),
                  top:
                    route.name === `${t("bottomTab.txt3")}`
                      ? RFPercentage(-2)
                      : RFPercentage(0.5),
                  fontFamily: isFocused
                    ? "Poppins_500Medium"
                    : "Poppins_500Medium",
                }}
              >
                {typeof label === "string"
                  ? label.length > 9
                    ? label.slice(0, 9) + `..`
                    : label
                  : null}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

// Export the DrawerNavigator instead of TabNavigator
export default DrawerNavigator;

const styles = StyleSheet.create({
  // Tab Bar Styles
  tabBarContainer: {
    alignItems: "center",
    justifyContent: "center",
    // Height is set dynamically in the component as RFPercentage(10) + inset.
    // No position:absolute / bottom:0 so the bar flows below screen content
    // and never hides behind the Android gesture bar.
  },
  tabButton: {
    alignItems: "center",
    flex: 1,
  },
  activeTab: {
    fontWeight: "bold",
  },
  labelContainer: {
    width: "95%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    height: "100%",
    top: Platform.OS === "ios" ? RFPercentage(0.6) : 0,
  },
  middle: {
    width: RFPercentage(8.5),
    height: RFPercentage(8.5),
  },
  imgStyle: {
    width: RFPercentage(3),
    height: RFPercentage(3),
  },
  count: {
    position: "absolute",
    top: RFPercentage(-0.8),
    right: RFPercentage(-0.8),
    backgroundColor: Colors.primary,
    borderRadius: RFPercentage(100),
    width: RFPercentage(2),
    height: RFPercentage(2),
    alignItems: "center",
    justifyContent: "center",
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.9,
  },
  avatarGradient: {
    width: RFPercentage(8),
    height: RFPercentage(8),
    borderRadius: RFPercentage(4),
    padding: 2,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: RFPercentage(1),
  },
  avatarContainer: {
    width: RFPercentage(8),
    height: RFPercentage(8),
    borderRadius: RFPercentage(4),
    padding: 2,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: RFPercentage(1),
    borderWidth: 2,
    borderColor: Colors.white3,
  },
  gradientHeader: {
    paddingVertical: RFPercentage(3),
    paddingHorizontal: RFPercentage(2),
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  drawerItemsGradient: {
    flex: 1,
    paddingTop: RFPercentage(2),
  },
  activeDrawerItem: {
    borderRadius: 12,
    overflow: "hidden",
    marginHorizontal: RFPercentage(1),
    marginVertical: RFPercentage(0.5),
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },

  // Option 3 Glassmorphism Styles
  avatarGlassContainer: {
    marginBottom: RFPercentage(1),
  },

  drawerHeader: {
    paddingBottom: 20,
  },
  glassContainer: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.whiteAlpha10,
    backgroundColor: Colors.whiteAlpha05,
  },
  headerContent: {
    padding: 20,
    alignItems: "center",
  },
  avatarWrapper: {
    marginBottom: 10,
  },
  avatarGlassBorder: {
    width: RFPercentage(13),
    height: RFPercentage(13),
    borderRadius: RFPercentage(100),
    padding: 3,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(12, 16, 60, 0.06)",
    backgroundColor: "rgba(12, 16, 60, 0.28)",
    justifyContent: "center",
    alignItems: "center",
  },
  userImage: {
    width: RFPercentage(13),
    height: RFPercentage(13),
    borderRadius: RFPercentage(100),
  },
  userName: {
    fontSize: RFPercentage(1.9),
    marginTop: RFPercentage(0.3),
    textShadowColor: Colors.blackAlpha30,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  userEmail: {
    fontSize: RFPercentage(1.5),
    marginTop: RFPercentage(0.9),
  },
  drawerItemsContainer: {
    flex: 1,
    paddingHorizontal: 15,
  },
  drawerItem: {
    marginBottom: 8,
    borderRadius: 12,
    overflow: "hidden",
  },
  activeItemGlass: {
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.categoryBadgeBg,
    backgroundColor: Colors.whiteAlpha61,
  },
  activeItemGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  inactiveItemContainer: {
    flexDirection: "row",
    // alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "rgba(255, 255, 255, 0.09)",
    borderRadius: 12,
  },
  iconContainer: {
    width: 24,
    height: 24,
    marginRight: 8,
  },
  drawerItemText: {
    flex: 1,
    fontSize: RFPercentage(1.6),
    lineHeight: RFPercentage(2.2),
  },
  activeIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: 8,
  },
  drawerFooter: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    paddingTop: 20,
  },
  footerGlass: {
    borderRadius: 10,
    padding: 15,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.whiteAlpha10,
    alignItems: "center",
  },
  versionText: {
    fontSize: 12,
    marginBottom: 5,
    textAlign: "center",
  },
  copyrightText: {
    fontSize: 11,
    textAlign: "center",
  },
  drawerContentScrollViewContentContainer: { flexGrow: 1 },
  view: { borderBottomColor: "transparent" },
  christmasHeaderBleed: { marginHorizontal: -DRAWER_CONTENT_SPACING },
  // Label + optional "Christmas deal" pill. Wraps instead of squeezing, so the
  // pill drops under the label on narrow drawers rather than stretching.
  drawerLabelRow: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    alignSelf: "center",
    columnGap: RFPercentage(0.8),
    rowGap: RFPercentage(0.4),
  },
  drawerLabelText: { flex: 0, flexShrink: 1 },
  dealPill: {
    alignSelf: "center",
    flexShrink: 0,
    backgroundColor: ChristmasColors.berry,
    borderRadius: 999,
    paddingHorizontal: RFPercentage(0.9),
    paddingVertical: RFPercentage(0.2),
  },
  dealPillText: {
    color: ChristmasColors.white,
    fontSize: RFPercentage(1.15),
    lineHeight: RFPercentage(1.6),
    fontFamily: "Poppins_600SemiBold",
    includeFontPadding: false,
  },
  avatarInitialsText: {
    fontSize: RFPercentage(4),
    lineHeight: RFPercentage(6),
  },
  blurView: { backgroundColor: Colors.whiteAlpha61 },
  view2: {
    backgroundColor: Colors.lastMsgTextColor,
    shadowColor: Colors.white,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
  view3: {
    bottom: RFPercentage(3.5),
  },
  text: {
    color: "white",
    fontSize: RFPercentage(1.3),
    fontFamily: "Poppins_400Regular",
  },
});
