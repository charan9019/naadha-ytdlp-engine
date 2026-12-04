"use client";
import { PlaylistDetail } from "@/naadha/site/PlaylistViews";
import { useParams } from "next/navigation";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <PlaylistDetail id={id} />;
}
