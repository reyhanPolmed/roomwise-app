import { getOptionalViewer } from "@/lib/auth";
import { Workspace } from "@/components/workspace";
export const dynamic = "force-dynamic";
export default async function Home() {
  const viewer = await getOptionalViewer();
  return <Workspace viewer={viewer} page="home" />;
}
