import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { FIREBASE_DB } from "../../firebaseConfig";
import {
  CHRISTMAS_YEARLY_PLAN,
  isChristmasCampaignActive,
  isChristmasYearlyDealActive,
} from "../config/christmas";
import { isFounderActive } from "./Founder.service";

/**
 * After a successful yearly purchase while the Christmas deal runs:
 *  - the user is on the Christmas Yearly plan (its own plan type), and
 *  - an ACTIVE founder's Founder plan converts into Christmas Yearly: their
 *    free Founder days end today (founderStatus "converted") and the paid
 *    first year starts now. The Founder badge is untouched (isFounder stays).
 *
 * `userData` must be the REAL user record (never dev dummy data), because the
 * founder fields are written to Firestore from it.
 * Returns whether a Founder plan was converted (for the success copy).
 */
export const applyChristmasYearlyPurchase = async (
  userId: string | undefined,
  userData: any,
): Promise<{ founderConverted: boolean }> => {
  if (
    !userId ||
    !isChristmasCampaignActive() ||
    !isChristmasYearlyDealActive()
  ) {
    return { founderConverted: false };
  }
  const founderConverted = isFounderActive(userData);
  try {
    await updateDoc(doc(FIREBASE_DB, "users", userId), {
      planType: CHRISTMAS_YEARLY_PLAN,
      ...(founderConverted
        ? {
            founderStatus: "converted",
            founderConvertedAt: serverTimestamp(),
          }
        : {}),
    });
  } catch (error) {
    console.log("[ChristmasDeal] applyChristmasYearlyPurchase failed:", error);
    return { founderConverted: false };
  }
  return { founderConverted };
};
