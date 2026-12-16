import { useEffect, useState, type ComponentType } from "react";
import { useBlocker, type Blocker } from "react-router";
import { useReducedMotion } from "@/lib/hooks/use-reduced-motion";
import { canAnimateRoute } from "./route-curtain-policy";

export type RouteCurtainProps = { blocker: Blocker; reduced: boolean };

/** Navigation is immediately available even if the effects bundle is offline. */
export function DeferredRouteCurtain() {
  const { reduced } = useReducedMotion();
  const [Transition, setTransition] = useState<ComponentType<RouteCurtainProps> | null>(null);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !!Transition &&
      !nextLocation.state?.umaMatchCurtain &&
      !reduced &&
      !document.hidden &&
      typeof Element.prototype.animate === "function" &&
      canAnimateRoute(currentLocation.pathname, nextLocation.pathname),
  );
  useEffect(() => {
    let active = true;
    void import("./route-curtain")
      .then(({ RouteTransition }) => {
        if (active) setTransition(() => RouteTransition);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  return Transition ? <Transition blocker={blocker} reduced={reduced} /> : null;
}
