import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  TouchableWithoutFeedback,
  Keyboard,
  Dimensions,
  TouchableOpacity,
} from "react-native";
import { RFPercentage } from "react-native-responsive-fontsize";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { AntDesign, FontAwesome6 } from "@expo/vector-icons";

// Components
import Nav from "../components/common/Nav";
import InputField from "../components/common/AuthInputField";
import NotFound from "../components/common/NotFound";
import FilterButtons from "../components/common/FilterButtons";
import TopRatedUserCard from "../components/common/TopRatedUserCard";
import TaskCard from "../components/common/TaskCard";
import TopRatedExplore from "../components/common/TopRatedExplore";
// Hooks & Context
import { useHomeScreen } from "../hooks/useHomeScreen";
import { useExitAppOnBack } from "../utils/appBack";
import { usePostContext } from "../contexts/PostContext";
import FounderBanner from "../components/common/FounderBanner";
import ReferralCodePrompt from "../components/referral/ReferralCodePrompt";
import { sortBoostedFirst } from "../components/referral/boost";
import { useReferralOnboarding } from "../hooks/useReferralSummary";
// Utils & Config
import {
  formatCurrency,
  getCurrencyInfo,
  convertCurrency,
} from "../utils/currencyChange";
import Colors from "../config/Colors";
import { isChristmasCampaignActive } from "../config/christmas";
import ChristmasHomeHeader from "../components/christmas/ChristmasHomeHeader";
import ChristmasDealCard from "../components/christmas/ChristmasDealCard";
import {
  ChristmasCategoryChips,
  ChristmasHomeIdeas,
} from "../components/christmas/ChristmasHomeIdeas";
import {
  HolidayIdeaKey,
  matchesHolidayIdea,
} from "../components/christmas/holidayIdeas";

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { refreshing } = usePostContext();
  useExitAppOnBack();
  const isChristmas = useRef(isChristmasCampaignActive()).current;
  const [holidayIdea, setHolidayIdea] = useState<HolidayIdeaKey | null>(null);
  const referralOnboarding = useReferralOnboarding();

  const {
    t,
    theme,
    filterOptions,
    activeFilter,
    searchQuery,
    setSearchQuery,
    setActiveFilter,
    topRatedUsers,
    topRatedLoading,
    displayTasks,
    activeIndices,
    setActiveIndices,
    selectedLocation,
    loading,
    handleRefresh,
    handleClearLocation,
    currentLocation,
  } = useHomeScreen();

  // Memoized currency conversion function
  const getConvertedCompensation = useCallback(
    (task: any) => {
      if (task.compensationType !== "Monitarely") return null;

      try {
        const originalAmount = parseFloat(task.monitarily) || 0;

        if (!currentLocation) {
          return task.currencyInfo
            ? `${task.currencyInfo.symbol}${originalAmount.toLocaleString()}`
            : `$${originalAmount.toLocaleString()}`;
        }

        if (!task.currencyInfo) {
          return formatCurrency(originalAmount, currentLocation);
        }

        const targetCurrency = getCurrencyInfo(currentLocation).code;
        const convertedAmount = convertCurrency(
          originalAmount,
          task.currencyInfo.code,
          targetCurrency,
        );

        return formatCurrency(convertedAmount, currentLocation);
      } catch (error) {
        console.error("Currency conversion error:", error);
        return task.currencyInfo
          ? `${task.currencyInfo.symbol}${parseFloat(task.monitarily) || 0}`
          : `$${parseFloat(task.monitarily) || 0}`;
      }
    },
    [currentLocation],
  );

  // Handle task press
  const handleTaskPress = useCallback(
    (task: any) => {
      navigation.navigate("OfferDetail", { postRequest: task });
    },
    [navigation],
  );

  // Handle top rated user press
  const handleUserPress = useCallback(
    (user: any) => {
      navigation.navigate("TopRatedUserProfile", {
        user,
        applier: false,
        postRequest: {},
      });
    },
    [navigation],
  );

  // Handle image scroll
  const handleImageScroll = useCallback((index: number, slideIndex: number) => {
    setActiveIndices((prev) => ({ ...prev, [index]: slideIndex }));
  }, []);

  // Memoized so the horizontal list can skip re-invoking it for unchanged rows.
  const renderTopRatedUser = useCallback(
    ({ item }) => (
      <TopRatedUserCard
        user={item}
        onPress={() => handleUserPress(item)}
        darkMode={theme.mode === "dark"}
        t={t}
      />
    ),
    [handleUserPress, theme, t],
  );

  // Memoized so FlatList can skip re-invoking it for unchanged rows.
  const renderTaskItem = useCallback(
    ({ item, index }) => (
      <TaskCard
        task={item}
        index={index}
        onPress={handleTaskPress}
        activeIndex={activeIndices[index] || 0}
        onImageScroll={handleImageScroll}
        getConvertedCompensation={getConvertedCompensation}
        theme={theme}
        t={t}
      />
    ),
    [
      handleTaskPress,
      activeIndices,
      handleImageScroll,
      getConvertedCompensation,
      theme,
      t,
    ],
  );

  // Render loading state
  const renderLoading = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator
        size="large"
        color={theme.mode === "dark" ? Colors.darkGrey : Colors.primary}
      />
      <Text
        style={[
          styles.loadingText,
          { color: theme.mode === "dark" ? Colors.darkGrey : Colors.primary },
        ]}
      >
        {t("home.txt12")}
      </Text>
    </View>
  );

  // Holiday idea chip (Christmas) narrows the already-filtered list further.
  const visibleTasks = useMemo(
    () =>
      holidayIdea
        ? sortBoostedFirst(
            displayTasks.filter((task) => matchesHolidayIdea(task, holidayIdea)),
          )
        : sortBoostedFirst(displayTasks),
    [displayTasks, holidayIdea],
  );

  // Render task list
  const renderTaskList = () => (
    <FlatList
      data={visibleTasks}
      keyExtractor={(item) => item.id}
      scrollEventThrottle={16}
      renderItem={renderTaskItem}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={7}
      removeClippedSubviews
      // The page ScrollView does the scrolling; keep the empty state from being dragged.
      scrollEnabled={visibleTasks.length > 0}
      ListEmptyComponent={
        !loading && (
          <View style={styles.notFoundContainer}>
            <NotFound
              title={
                isChristmas
                  ? t("emptyStates.xmas.home.title")
                  : t("home.txt11")
              }
              subtitle={
                isChristmas ? t("emptyStates.xmas.home.subtitle") : undefined
              }
              christmas={isChristmas}
            />
          </View>
        ) as any
      }
    />
  );

  const searchField = (
    <InputField
      placeholder={t("home.txt2")}
      placeholderColor={theme.grey}
      height={RFPercentage(6)}
      backgroundColor={
        isChristmas
          ? Colors.white
          : theme.mode === "dark"
            ? Colors.hom2
            : Colors.hom1
      }
      borderWidth={0}
      borderRadius={isChristmas ? 14 : 10}
      color={isChristmas ? Colors.blueDark : theme.heading}
      handleFeild={setSearchQuery}
      value={searchQuery}
      icon={true}
      fontSize={RFPercentage(1.7)}
      width={isChristmas ? "100%" : "97%"}
    />
  );

  return (
    <View style={{ backgroundColor: theme.white, flex: 1 }}>
      <StatusBar
        barStyle={
          isChristmas || theme.mode === "dark" ? "light-content" : "dark-content"
        }
        backgroundColor="transparent"
        translucent
      />

      {/* Navigation Header */}
      {isChristmas ? (
        <ChristmasHomeHeader
          title={t("home.txt1")}
          subtitle={t("login.xmas.greeting")}
        >
          {searchField}
        </ChristmasHomeHeader>
      ) : (
        <Nav
          gradient
          gradientColors={[Colors.primary, Colors.blueDark3]}
          title={t("home.txt1")}
        />
      )}
      
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          style={[styles.scrollView, { backgroundColor: theme.white }]}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
        >
          {isChristmas && <ChristmasDealCard />}
          {/* During Christmas the Founder banner lives on Profile instead. */}
          {!isChristmas && <FounderBanner />}
          <View style={[styles.screen, { backgroundColor: theme.white }]}>
            {/* Search Input (moves into the header during Christmas) */}
            {!isChristmas && (
              <View style={styles.searchContainer}>{searchField}</View>
            )}

            {isChristmas ? (
              <>
                {/* Holiday ideas → filter the nearby requests below */}
                <ChristmasHomeIdeas
                  isDark={theme.mode === "dark"}
                  activeIdea={holidayIdea}
                  onChangeIdea={setHolidayIdea}
                />
                {/* Same categories/filtering as FilterButtons, as pills */}
                <ChristmasCategoryChips
                  filters={filterOptions}
                  activeFilter={activeFilter}
                  onFilterPress={setActiveFilter}
                  isDark={theme.mode === "dark"}
                />
              </>
            ) : (
              <>
                {/* Categories Section */}
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: theme.heading }]}>
                    {t("home.txt3")}
                  </Text>
                </View>

                {/* Filter Buttons */}
                <FilterButtons
                  filters={filterOptions}
                  activeFilter={activeFilter}
                  onFilterPress={setActiveFilter}
                  theme={theme}
                />
              </>
            )}

            {/* Top Rated Users Section */}
            {/* Loading only ever shows before the very first fetch resolves
                (no cached data yet). Every subsequent focus refreshes silently
                behind the already-visible list/banner — no spinner, no flicker. */}
            {topRatedLoading ? (
              <View style={styles.topRatedLoadingContainer}>
                <ActivityIndicator size="small" color={Colors.primary} />
              </View>
            ) : topRatedUsers?.length > 0 ? (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: theme.heading }]}>
                    {t("profileRank.txt1")}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => navigation.navigate("TopRatedUsers")}
                  >
                    <Text
                      style={[
                        styles.seeAllText,
                        {
                          color:
                            theme.mode === "dark"
                              ? Colors.darkGrey
                              : Colors.primary,
                        },
                      ]}
                    >
                      {t("profileRank.txt2")}
                    </Text>
                  </TouchableOpacity>
                </View>

                <FlatList
                  horizontal
                  data={topRatedUsers}
                  keyExtractor={(item) => item.userId}
                  style={styles.topRatedList}
                  contentContainerStyle={styles.topRatedContainer}
                  showsHorizontalScrollIndicator={false}
                  renderItem={renderTopRatedUser}
                  initialNumToRender={5}
                  windowSize={5}
                  removeClippedSubviews
                />
              </>
            ) : (
              <TopRatedExplore t={t} navigation={navigation} theme={theme} />
            )}

            {/* Recent Requests Section */}
            <View style={[styles.sectionHeader, styles.recentRequestsHeader]}>
              <Text style={[styles.sectionTitle, { color: theme.heading }]}>
                {t("home.txt9")}
              </Text>

              <View style={styles.locationContainer}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    navigation.navigate("Location", { home: true })
                  }
                >
                  <Text
                    style={[
                      styles.locationText,
                      {
                        color:
                          theme.mode === "dark"
                            ? Colors.darkGrey
                            : Colors.primary,
                      },
                    ]}
                  >
                    {selectedLocation.name2
                      ? selectedLocation.name2.length > 15
                        ? `${selectedLocation.name2.slice(0, 15)}...`
                        : selectedLocation.name2
                      : t("location.by")}
                  </Text>
                </TouchableOpacity>

                {selectedLocation.name2 && (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.clearLocationButton}
                    onPress={handleClearLocation}
                  >
                    <AntDesign
                      name="closecircle"
                      size={RFPercentage(2.5)}
                      color={
                        theme.mode === "dark" ? Colors.darkGrey : Colors.primary
                      }
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Tasks List */}
            {loading ? renderLoading() : renderTaskList()}

            <View style={styles.bottomSpacing} />
          </View>
        </ScrollView>
      </TouchableWithoutFeedback>
      <ReferralCodePrompt
        visible={referralOnboarding.promptVisible}
        onClose={referralOnboarding.closePrompt}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "flex-start",
    alignItems: "center",
  },
  scrollView: {
    width: "100%",
  },
  searchContainer: {
    width: "100%",
    alignItems: "center",
    marginTop: RFPercentage(2),
  },
  sectionHeader: {
    width: "90%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: RFPercentage(2),
  },
  recentRequestsHeader: {
    marginTop: RFPercentage(2.5),
  },
  sectionTitle: {
    fontSize: RFPercentage(1.9),
    fontFamily: "Poppins_600SemiBold",
  },
  seeAllText: {
    fontSize: RFPercentage(1.7),
    fontFamily: "Poppins_600SemiBold",
  },
  topRatedList: {
    width: "100%",
    alignSelf: "stretch",
  },
  topRatedLoadingContainer: {
    width: "100%",
    paddingVertical: RFPercentage(3),
    alignItems: "center",
    justifyContent: "center",
  },
  topRatedContainer: {
    paddingHorizontal: RFPercentage(2),
    paddingVertical: RFPercentage(1),
    alignItems: "flex-start",
    justifyContent: "flex-start",
  },
  locationContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  locationText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: RFPercentage(1.8),
  },
  clearLocationButton: {
    marginLeft: RFPercentage(1),
  },
  loadingContainer: {
    marginTop: RFPercentage(18),
    alignItems: "center",
  },
  loadingText: {
    fontSize: RFPercentage(1.8),
    fontFamily: "Poppins_500Medium",
    marginTop: RFPercentage(0.5),
  },
  notFoundContainer: {
    bottom: RFPercentage(9),
  },
  bottomSpacing: {
    marginBottom: RFPercentage(6),
  },
});

export default HomeScreen;
