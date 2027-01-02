import { useEffect, useEffectEvent, useState } from "react";
import { Text } from "~/components/ui/Text";

export const TimeLeft = ({
  endsAt,
  onTimeUp,
}: {
  endsAt: number;
  onTimeUp: () => void;
}) => {
  const [now, setNow] = useState(Date.now);
  const finish = useEffectEvent(onTimeUp);
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
      if (Date.now() < endsAt) return;
      clearInterval(interval);
      finish();
    }, 250);
    return () => {
      clearInterval(interval);
    };
  }, [endsAt]);

  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return (
    <Text role="timer" className="font-bold text-[19px] text-ink">
      {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}
    </Text>
  );
};
