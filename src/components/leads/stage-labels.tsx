"use client";

import { createContext, useContext } from "react";
import { stageLabelsFor } from "@/lib/leads";

const Ctx = createContext<{ labels: ReturnType<typeof stageLabelsFor>; commercial: boolean }>({ labels: stageLabelsFor(false), commercial: false });

/** Gives every pipeline screen the stage words for the current mode (set once in the app shell). */
export function StageLabelsProvider({ commercial, children }: { commercial: boolean; children: React.ReactNode }) {
  return <Ctx.Provider value={{ labels: stageLabelsFor(commercial), commercial }}>{children}</Ctx.Provider>;
}
export const useStageLabels = () => useContext(Ctx).labels;
export const useCommercialMode = () => useContext(Ctx).commercial;
