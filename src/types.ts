export interface VideoComment {
  videoId: string;
  videoTitle: string;
  author: string;
  text: string;
  likeCount: number;
  publishedAt: string;
}

export interface AnalysisRequest {
  productDescription: string;
  videoUrls: string[];
  language?: string;
}

export interface SentimentReport {
  videoId: string;
  videoTitle: string;
  totalCommentsAnalyzed: number;
  emotionalTemperature: {
    score: number; // -10 (very negative) to +10 (very positive)
    label: string;
    description: string;
  };
  mainComplaints: {
    complaint: string;
    frequency: string;
    severity: "low" | "medium" | "high";
    exampleComments: string[];
  }[];
  mainPraises: {
    praise: string;
    frequency: string;
    impact: "low" | "medium" | "high";
    exampleComments: string[];
  }[];
  productOpportunities: {
    opportunity: string;
    rationale: string;
    priority: "low" | "medium" | "high";
  }[];
  competitiveInsights: string[];
  executiveSummary: string;
}

export interface AnalysisResult {
  productDescription: string;
  analyzedAt: string;
  reports: SentimentReport[];
  overallInsights: {
    crossVideoPatterns: string[];
    marketGaps: string[];
    topRecommendations: string[];
  };
}
