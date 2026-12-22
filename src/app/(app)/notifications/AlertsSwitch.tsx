'use client';

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { HiBellAlert } from "react-icons/hi2";
import { areAlertsOn, setAlerts } from "@/app/components/shell/Alerts";
import { useT } from "@/i18n/client";

/** Notifications of the computer or phone, while Hertz is open in a tab. */
const AlertsSwitch = () => {
  const t = useT();
  const [isOn, setIsOn] = useState<boolean | null>(null);
  useEffect(() => setIsOn(areAlertsOn()), []);
  if (isOn === null || !("Notification" in window)) return null;

  const toggle = async () => {
    if (!isOn && await Notification.requestPermission() !== "granted") {
      toast.error(t("Your browser blocks notifications for this site. Allow them in its settings."));
      return;
    }
    setAlerts(!isOn);
    setIsOn(!isOn);
  };

  return (
    <div className="my-4 flex items-center gap-4 rounded-panel bg-surface p-4">
      <HiBellAlert size={24} aria-hidden="true" className="shrink-0 text-signal" />
      <p id="alerts-text" className="min-w-0 flex-1 text-sm">
        <strong className="block text-base">{t("Alerts on this device")}</strong>
        {t("When Hertz is open in another tab. They name the sender, never the message.")}
      </p>
      <button type="button" role="switch" aria-checked={isOn} aria-label={t("Alerts on this device")} aria-describedby="alerts-text" onClick={toggle} className="switch"><span /></button>
    </div>
  );
};

export default AlertsSwitch;
