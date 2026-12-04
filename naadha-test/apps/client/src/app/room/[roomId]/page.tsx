import Link from "next/link";
import { NewSyncer } from "@/components/NewSyncer";
import { DEMO_ROOM_ID, IS_DEMO_MODE } from "@/lib/demo";
import { validateFullRoomId } from "@/lib/room";
import { redirect } from "next/navigation";

// Force dynamic rendering and disable caching
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Page({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;

  if (IS_DEMO_MODE && roomId !== DEMO_ROOM_ID) {
    redirect("/");
  }

  if (!validateFullRoomId(roomId)) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-[var(--nd-bg)] px-6 text-center">
        <div className="nd-label">Invalid room code</div>
        <div className="font-mono text-3xl font-semibold tracking-[0.15em]">{roomId.slice(0, 12)}</div>
        <div className="text-sm text-[var(--nd-text-dim)]">Room codes are exactly 6 digits.</div>
        <Link href="/" className="nd-btn nd-btn-primary mt-2">
          Back to lobby
        </Link>
      </div>
    );
  }

  return <NewSyncer roomId={roomId} />;
}
