import fs from "fs";
import path from "path";
import AppShell from "@/components/AppShell";
import type { AnalysisData } from "@/lib/types";

export default function HomePage() {
  const filePath = path.join(process.cwd(), "public", "data", "analysis.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  const analysis: AnalysisData = JSON.parse(raw);

  return <AppShell analysis={analysis} />;
}
