import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { FIREBASE_AUTH, FIREBASE_DB } from "../../firebaseConfig";

/**
 * Live Post Boost balance of the signed-in user (referralAccounts/{uid},
 * written only by Buez-Server). Live so a credit earned a moment ago — e.g.
 * by the post just created — shows up without a refresh.
 */
export const useBoostCredits = () => {
  const [credits, setCredits] = useState(0);
  const uid = FIREBASE_AUTH.currentUser?.uid;

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      doc(FIREBASE_DB, "referralAccounts", uid),
      (snap) => setCredits(Number(snap.data()?.boostCredits || 0)),
      () => setCredits(0),
    );
  }, [uid]);

  return credits;
};
