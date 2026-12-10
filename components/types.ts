import type { Data } from "@/lib/types.ts";
import type { Tab } from "@/app/page.tsx";

export interface ViewProps {
  data: Data;
  update: (fn: (d: Data) => Data) => void;
  today: string;
  go: (tab: Tab) => void;
}
