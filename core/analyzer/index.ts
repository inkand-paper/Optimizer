import { analyzeSeo, SeoMetrics } from './seo';
import { analyzeSecurity, SecurityMetrics } from './security';
import { analyzePerformance, PerformanceMetrics } from './performance';
import { safeFetch } from '@/lib/ssrf';

export interface FullAuditResult {
  url: string;
  timestamp: string;
  overallScore: number;
  sections: {
    seo: { score: number; metrics: SeoMetrics; suggestions: string[] };
    security: { score: number; metrics: SecurityMetrics; suggestions: string[] };
    performance: { score: number; metrics: PerformanceMetrics; suggestions: string[] };
  };
}

export async function runFullAudit(url: string): Promise<FullAuditResult> {
  const startTime = Date.now();
  
  try {
    const response = await safeFetch(url, {
      headers: { 'User-Agent': 'NextOptimizerBot/2.0' },
      next: { revalidate: 0 },
      timeoutMs: 10000,
    });
    
    if (!response.ok) {
      throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
    }
    
    const rawHtml = await response.text();
    const html = rawHtml.slice(0, 2 * 1024 * 1024); // Cap HTML analysis at 2MB
    const loadTimeMs = Date.now() - startTime;
    const headers = response.headers;

    const seoResult = analyzeSeo(html);
    const securityResult = analyzeSecurity(url, headers);
    const performanceResult = analyzePerformance(html, loadTimeMs, headers);

    const overallScore = Math.round(
      (seoResult.score * 0.4) + 
      (securityResult.score * 0.3) + 
      (performanceResult.score * 0.3)
    );

    return {
      url,
      timestamp: new Date().toISOString(),
      overallScore,
      sections: {
        seo: seoResult,
        security: securityResult,
        performance: performanceResult
      }
    };
  } catch (error) {
    throw new Error(`Audit failed for ${url}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
