import React, { useEffect, useRef, useState } from "react";
import { StyleProp, Text, TextStyle } from "react-native";

type Props = {
  text: string;
  /** Start typing when true; while false nothing is visible (space is kept). */
  play: boolean;
  /** Milliseconds per character. */
  charDelay: number;
  /** Show the whole text at once (e.g. Reduce Motion). */
  instant?: boolean;
  onDone?: () => void;
  style?: StyleProp<TextStyle>;
};

/**
 * Types `text` out character by character. The not-yet-typed part is rendered
 * transparent, so the final line wrapping and height are reserved from the
 * start — nothing around it moves while it types. Only this component
 * re-renders on each tick.
 */
const TypewriterText: React.FC<Props> = ({
  text,
  play,
  charDelay,
  instant = false,
  onDone,
  style,
}) => {
  // Array.from keeps umlauts / emoji (surrogate pairs) whole.
  const chars = Array.from(text);
  const [count, setCount] = useState(instant && play ? chars.length : 0);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!play) {
      setCount(0);
      return;
    }
    if (instant || chars.length === 0) {
      setCount(chars.length);
      onDoneRef.current?.();
      return;
    }
    let typed = 0;
    setCount(0);
    const timer = setInterval(() => {
      typed += 1;
      setCount(typed);
      if (typed >= chars.length) {
        clearInterval(timer);
        onDoneRef.current?.();
      }
    }, charDelay);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, play, charDelay, instant]);

  return (
    <Text style={style} accessibilityLabel={text}>
      {chars.slice(0, count).join("")}
      <Text style={{ color: "transparent" }}>
        {chars.slice(count).join("")}
      </Text>
    </Text>
  );
};

export default TypewriterText;
