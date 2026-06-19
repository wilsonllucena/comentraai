import "dotenv/config";
import { eq, and } from "drizzle-orm";
import { fetchVideoComments, extractVideoId } from "./tools/youtube-tool.js";
import { analyzeSentiment, generateOverallInsights } from "./agents/sentiment-agent.js";
import { db } from "../db/index.js";
import { videosAnalisados } from "../db/schema.js";
import { AnalysisRequest, AnalysisResult, SentimentReport } from "../types.js";

async function getCachedReport(videoId: string, language: string): Promise<SentimentReport | null> {
  const [row] = await db
    .select()
    .from(videosAnalisados)
    .where(and(eq(videosAnalisados.videoId, videoId), eq(videosAnalisados.language, language)));
  return row?.report ?? null;
}

async function saveReport(
  videoId: string,
  videoUrl: string,
  language: string,
  report: SentimentReport
): Promise<void> {
  await db
    .insert(videosAnalisados)
    .values({
      videoId,
      videoUrl,
      videoTitle: report.videoTitle,
      language,
      report,
      totalComments: report.totalCommentsAnalyzed,
    })
    .onConflictDoUpdate({
      target: [videosAnalisados.videoId, videosAnalisados.language],
      set: {
        report,
        videoTitle: report.videoTitle,
        totalComments: report.totalCommentsAnalyzed,
      },
    });
}

export async function runAnalysis(request: AnalysisRequest): Promise<AnalysisResult> {
  const { productDescription, videoUrls, language = "Portuguese (Brazil)" } = request;

  if (!productDescription?.trim()) throw new Error("Descrição do produto é obrigatória.");
  if (!videoUrls?.length) throw new Error("Informe ao menos uma URL de vídeo.");

  console.log(`[Mastra] Iniciando análise de ${videoUrls.length} vídeo(s)...`);

  const reports: SentimentReport[] = [];

  for (const url of videoUrls) {
    const videoId = extractVideoId(url);
    if (!videoId) throw new Error(`URL inválida: ${url}`);

    const cached = await getCachedReport(videoId, language);

    if (cached) {
      console.log(`[Mastra] Cache hit: "${cached.videoTitle}" (${language}) — pulando análise`);
      reports.push(cached);
      continue;
    }

    console.log(`[Mastra] Cache miss: buscando comentários para ${url}`);
    const { comments, videoTitle } = await fetchVideoComments(url, 200);
    console.log(`[Mastra] ${comments.length} comentários obtidos. Analisando...`);

    const report = await analyzeSentiment(comments, videoTitle, videoId, productDescription, language);
    await saveReport(videoId, url, language, report);
    console.log(`[Mastra] Análise concluída e salva: "${videoTitle}"`);

    reports.push(report);
  }

  let overallInsights = { crossVideoPatterns: [] as string[], marketGaps: [] as string[], topRecommendations: [] as string[] };

  if (reports.length > 1) {
    console.log("[Mastra] Gerando insights consolidados...");
    overallInsights = await generateOverallInsights(reports, productDescription, language);
  } else if (reports.length === 1) {
    overallInsights = {
      crossVideoPatterns: reports[0].competitiveInsights.slice(0, 3),
      marketGaps: reports[0].productOpportunities.slice(0, 3).map((o) => o.opportunity),
      topRecommendations: reports[0].productOpportunities
        .filter((o) => o.priority === "high")
        .map((o) => o.opportunity),
    };
  }

  return { productDescription, analyzedAt: new Date().toISOString(), reports, overallInsights };
}
