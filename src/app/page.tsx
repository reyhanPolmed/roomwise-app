import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { Workspace } from "@/components/workspace";
export const dynamic = "force-dynamic";
export default async function Home() {
  let viewer;
  try {
    viewer = await getViewer();
  } catch (error) {
    if (error instanceof AppError && error.status === 401) redirect("/login");
    throw error;
  }
  return <Workspace viewer={viewer} page="home" />;
}
