import { useCallback, useEffect, useState } from "react";
import { OTP_COOLDOWN_SECONDS } from "../constants/validation";

export const useOtpCooldown = (initialSeconds = OTP_COOLDOWN_SECONDS) => {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [secondsLeft]);

  const startCooldown = useCallback(() => {
    setSecondsLeft(initialSeconds);
  }, [initialSeconds]);

  const resetCooldown = useCallback(() => {
    setSecondsLeft(0);
  }, []);

  return {
    secondsLeft,
    isCoolingDown: secondsLeft > 0,
    startCooldown,
    resetCooldown,
  };
};
