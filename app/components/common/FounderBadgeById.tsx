import React from "react";
import { StyleProp, ViewStyle } from "react-native";
import FounderBadge from "./FounderBadge";
import { useFounderStatus } from "../../hooks/useFounderStatus";

interface FounderBadgeByIdProps {
  userId?: string | null;
  user?: any;
  variant?: "avatar" | "pill";
  size?: number;
  style?: StyleProp<ViewStyle>;
}

const FounderBadgeById: React.FC<FounderBadgeByIdProps> = ({
  userId,
  user,
  variant = "avatar",
  size,
  style,
}) => {
  // Snapshot already carries the flag → no read needed.
  const hasInlineFlag = typeof user?.isFounder === "boolean";
  const resolvedId = userId ?? user?.userId ?? user?.id ?? null;
  const looked = useFounderStatus(hasInlineFlag ? null : resolvedId);

  const target = hasInlineFlag
    ? user
    : looked?.isFounder
      ? { isFounder: true, founderNumber: looked.founderNumber }
      : null;

  if (!target) return null;

  return (
    <FounderBadge variant={variant} size={size} user={target} style={style} />
  );
};

export default FounderBadgeById;
