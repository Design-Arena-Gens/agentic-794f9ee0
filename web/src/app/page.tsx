import { Dashboard } from "@/components/Dashboard";
import { getFootballData } from "@/lib/football";

export default async function Home() {
  const data = await getFootballData();
  return <Dashboard data={data} />;
}
