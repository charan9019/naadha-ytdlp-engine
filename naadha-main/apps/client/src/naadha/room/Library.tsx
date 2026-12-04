"use client";
import { AudioUploaderMinimal } from "@/components/AudioUploaderMinimal";
import { InlineSearch } from "@/components/dashboard/InlineSearch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGlobalStore } from "@/store/global";
import { MyMusicPicker } from "./MyMusicPicker";
import { TrackList } from "./TrackList";

/** Queue, search and upload, in one tabbed column. */
export function Library() {
  const count = useGlobalStore((s) => s.audioSources.length);
  return (
    <Tabs defaultValue="queue" className="flex h-full min-h-0 flex-col gap-0">
      <TabsList className="shrink-0">
        <TabsTrigger value="queue">Queue · {count}</TabsTrigger>
        <TabsTrigger value="find">Find music</TabsTrigger>
        <TabsTrigger value="mine">My music</TabsTrigger>
        <TabsTrigger value="add">Add file</TabsTrigger>
      </TabsList>
      <TabsContent value="queue" className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        <TrackList />
      </TabsContent>
      <TabsContent value="find" className="min-h-0 flex-1 overflow-y-auto scrollbar-thin p-[var(--nd-pad)]">
        <InlineSearch />
      </TabsContent>
      <TabsContent value="mine" className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        <MyMusicPicker />
      </TabsContent>
      <TabsContent value="add" className="min-h-0 flex-1 overflow-y-auto scrollbar-thin py-[var(--nd-pad)]">
        <AudioUploaderMinimal />
        <p className="mx-4 mt-3 text-xs leading-relaxed text-[var(--nd-text-dim)]">
          Files are shared with everyone in the room. MP3, WAV, FLAC, OGG and M4A work best.
        </p>
      </TabsContent>
    </Tabs>
  );
}
