import { useEffect, useState } from "react";
import { Maximize, Minimize } from "lucide-react";
import { useTranslation } from "@/i18n";
import "../../features/stage/words";

export function Fullscreen() {
  const { t } = useTranslation("stageHome");
  const [active, setActive] = useState(() => !!document.fullscreenElement);
  const [error, setError] = useState(false);
  useEffect(() => {
    const update = () => setActive(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  if (!document.fullscreenEnabled) return null;
  async function toggle() {
    try {
      setError(false);
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setError(true);
    }
  }
  return (
    <>
      <button type="button" className="arena-fullscreen" onClick={() => void toggle()}>
        {active ? <Minimize /> : <Maximize />}
        {t(active ? "exitFullscreen" : "fullscreen")}
      </button>
      {error && <small role="alert">{t("fullscreenFailed")}</small>}
    </>
  );
}
