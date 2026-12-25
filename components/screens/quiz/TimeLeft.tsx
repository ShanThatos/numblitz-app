import { useEffect, useRef, useState } from "react";
import { Text } from "~/components/ui/Text";

/** The clock of a quiz or a test. */
export const TimeLeft = ({
  endsAt,
  onTimeUp,
}: {
  endsAt: number;
  onTimeUp: () => void;
}) => {
  const [now, setNow] = useState(Date.now);
  const latestOnTimeUp = useRef(onTimeUp);
  useEffect(() => {
    latestOnTimeUp.current = onTimeUp;
  });
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
      if (Date.now() < endsAt) return;
      clearInterval(interval);
      latestOnTimeUp.current();
    }, 250);
    return () => {
      clearInterval(interval);
    };
  }, [endsAt]);

  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return (
    <Text role="timer" className="text-[19px] text-ink font-bold">
      {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}
    </Text>
  );
};
