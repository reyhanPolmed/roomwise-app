import { getOptionalViewer } from "@/lib/auth";
import { Workspace } from "@/components/workspace";
export const dynamic = "force-dynamic";
export const metadata = { title: "Ruangan" };
export default async function Rooms() {
  const viewer = await getOptionalViewer();
  return <Workspace viewer={viewer} page="rooms" />;
}
