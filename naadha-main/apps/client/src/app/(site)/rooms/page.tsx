"use client";
import { NewSyncer } from "@/components/NewSyncer";
import { DEMO_ROOM_ID, IS_DEMO_MODE } from "@/lib/demo";
import { Lobby } from "@/naadha/lobby/Lobby";
import { useChatStore } from "@/store/chat";
import { useGlobalStore } from "@/store/global";
import { useRoomStore } from "@/store/room";
import { useEffect } from "react";

export default function RoomsPage() {
  const resetGlobalStore = useGlobalStore((state) => state.resetStore);
  const resetRoomStore = useRoomStore((state) => state.reset);
  const resetChatStore = useChatStore((state) => state.reset);

  useEffect(() => {
    if (IS_DEMO_MODE) return;
    // A fresh lobby means no leftover room state
    resetGlobalStore();
    resetRoomStore();
    resetChatStore();
  }, [resetGlobalStore, resetRoomStore, resetChatStore]);

  if (IS_DEMO_MODE) return <NewSyncer roomId={DEMO_ROOM_ID} />;
  return <Lobby />;
}
