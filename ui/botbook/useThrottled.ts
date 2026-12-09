import { useEffect, useRef } from "react";

const RELOAD_MS = 1000;

/** Calls `load` when `version` changes, at most once a `RELOAD_MS`. */
export function useThrottled(load: () => void, version: number) {
  const last = useRef(0);
  const latest = useRef(load);
  latest.current = load;
  useEffect(() => {
    const run = () => {
      last.current = Date.now();
      latest.current();
    };
    const wait = last.current + RELOAD_MS - Date.now();
    if (wait <= 0) {
      run();
      return;
    }
    const timer = setTimeout(run, wait);
    return () => clearTimeout(timer);
  }, [version]);
}
