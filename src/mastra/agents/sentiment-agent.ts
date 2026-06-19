import { Agent, type AgentConfig } from "@mastra/core/agent";
import { VideoComment, SentimentReport } from "../../types.js";
import { getModel } from "../config/provider.js";

const agentConfig: AgentConfig<"sentiment-analyst"> = {
  name: "sentiment-analyst",
  instructions: `You are an expert emotional intelligence and market research analyst specializing in consumer sentiment analysis of YouTube comments.
Your role is to identify patterns in user feedback, extract emotional signals, measure user acceptance or rejection, and generate strategic business recommendations.
Always respond with valid JSON only — no markdown, no prose outside the JSON structure.`,
  model: getModel(),
};

export const sentimentAgent: Agent<"sentiment-analyst"> = new Agent(agentConfig);

export async function analyzeSentiment(
  comments: VideoComment[],
  videoTitle: string,
  videoId: string,
  productDescription: string,
  language = "Portuguese (Brazil)"
): Promise<SentimentReport> {
  const commentsText = comments
    .slice(0, 150)
    .map((c, i) => `[${i + 1}] (${c.likeCount} likes) ${c.author}: ${c.text}`)
    .join("\n");

  const prompt = `LANGUAGE REQUIREMENT: Write ALL text values in the JSON response in ${language}. Every string field — descriptions, labels, complaints, praises, opportunities, insights, summaries — must be in ${language}. Do not use any other language.

PRODUCT CONTEXT:
The client is developing/researching: "${productDescription}"

VIDEO BEING ANALYZED:
Title: "${videoTitle}"
Video ID: ${videoId}

YOUTUBE COMMENTS (${comments.length} total):
${commentsText}

Perform a deep emotional and sentiment analysis of these comments and return ONLY a JSON object with this exact structure:
{
  "emotionalTemperature": {
    "score": <integer from -10 to +10>,
    "label": "<Very Negative | Negative | Mixed | Positive | Very Positive>",
    "description": "<2-3 sentence explanation of the emotional climate>"
  },
  "mainComplaints": [
    {
      "complaint": "<description>",
      "frequency": "<rare | occasional | frequent | very frequent>",
      "severity": "<low | medium | high>",
      "exampleComments": ["<example 1>", "<example 2>"]
    }
  ],
  "mainPraises": [
    {
      "praise": "<description>",
      "frequency": "<rare | occasional | frequent | very frequent>",
      "impact": "<low | medium | high>",
      "exampleComments": ["<example 1>", "<example 2>"]
    }
  ],
  "productOpportunities": [
    {
      "opportunity": "<specific feature or product idea>",
      "rationale": "<why users want this>",
      "priority": "<low | medium | high>"
    }
  ],
  "competitiveInsights": ["<insight about competitors or market gaps>"],
  "executiveSummary": "<3-4 sentence executive summary>"
}

Include at least 3-5 items in complaints, praises, and opportunities. Focus on patterns and emotions.`;

  const result = await sentimentAgent.generate(prompt);

  const responseText = result.text;
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Mastra agent did not return valid JSON in the analysis");
  }

  const parsed = JSON.parse(jsonMatch[0]);

  return {
    videoId,
    videoTitle,
    totalCommentsAnalyzed: comments.length,
    emotionalTemperature: parsed.emotionalTemperature,
    mainComplaints: parsed.mainComplaints ?? [],
    mainPraises: parsed.mainPraises ?? [],
    productOpportunities: parsed.productOpportunities ?? [],
    competitiveInsights: parsed.competitiveInsights ?? [],
    executiveSummary: parsed.executiveSummary ?? "",
  };
}

export async function generateOverallInsights(
  reports: SentimentReport[],
  productDescription: string,
  language = "Portuguese (Brazil)"
): Promise<{
  crossVideoPatterns: string[];
  marketGaps: string[];
  topRecommendations: string[];
}> {
  const reportsText = reports
    .map(
      (r) => `
Video: "${r.videoTitle}"
Temperature: ${r.emotionalTemperature.score}/10 (${r.emotionalTemperature.label})
Top Complaints: ${r.mainComplaints
        .slice(0, 3)
        .map((c) => c.complaint)
        .join("; ")}
Top Praises: ${r.mainPraises
        .slice(0, 3)
        .map((p) => p.praise)
        .join("; ")}
Top Opportunities: ${r.productOpportunities
        .slice(0, 3)
        .map((o) => o.opportunity)
        .join("; ")}
`
    )
    .join("\n---\n");

  const prompt = `LANGUAGE REQUIREMENT: Write ALL text values in the JSON response in ${language}. Every string must be in ${language}.

CLIENT'S PRODUCT: "${productDescription}"

ANALYSIS FROM ${reports.length} COMPETITOR VIDEOS:
${reportsText}

Return ONLY a JSON object with cross-video strategic insights:
{
  "crossVideoPatterns": ["<pattern seen across multiple videos>"],
  "marketGaps": ["<unmet need or gap in the market>"],
  "topRecommendations": ["<actionable recommendation for the client's product>"]
}

Provide 3-5 items in each array. Be specific and actionable.`;

  const result = await sentimentAgent.generate(prompt);

  const jsonMatch = result.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return { crossVideoPatterns: [], marketGaps: [], topRecommendations: [] };
  }

  return JSON.parse(jsonMatch[0]);
}
