import { InFlightAnalyses } from '../src/ai-tools/in-flight-analyses';
import { HeuristicResumeAnalyzer } from '../src/ai-tools/services/heuristic-resume-analyzer';
import { billingKit } from './billing-setup';
import { FakePdfTextExtractor } from './fakes/pdf-text-extractor';
import { FakeResumeAnalysisRepository } from './fakes/resume-analysis-repository';
import { settingsKit } from './settings-setup';
import { trailKit } from './trail-setup';

export function aiToolsKit() {
  const kit = billingKit();
  const trail = trailKit();
  return {
    ...kit,
    ...settingsKit(),
    trail,
    trails: trail.trails,
    extractor: new FakePdfTextExtractor(),
    analyzer: new HeuristicResumeAnalyzer(),
    analyses: new FakeResumeAnalysisRepository(),
    inFlight: new InFlightAnalyses(),
  };
}
