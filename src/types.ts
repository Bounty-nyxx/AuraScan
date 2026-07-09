export interface AnalysisResult {
  riskLevel: 'High' | 'Medium' | 'Low';
  findings: string[];
  confidenceScore: number;
  summary: string;
}

export interface RegionAlert {
  id: string;
  region: string;
  coordinates: string;
  date: string;
  riskLevel: 'High' | 'Medium' | 'Low';
  imageUrl: string;
}
