import { http } from '@/shared/lib/http';
import type {
  AiUsage,
  InterviewAnswer,
  InterviewResult,
  InterviewSession,
  LatestResumeAnalysis,
  ResumeAnalysis,
  ResumeAnalysisRequest,
} from '../interfaces/ai-tools.interface';
import {
  aiUsageSchema,
  interviewResultSchema,
  interviewSessionSchema,
  latestResumeAnalysisSchema,
  resumeAnalysisSchema,
} from '../schemas/ai-tools.schema';

function toFormData(request: ResumeAnalysisRequest): FormData {
  const body = new FormData();
  if (request.file) body.append('file', request.file);
  if (request.text) body.append('text', request.text);
  if (request.github) body.append('github', request.github);
  if (request.linkedinFile) body.append('linkedinFile', request.linkedinFile);
  if (request.linkedinText) body.append('linkedinText', request.linkedinText);
  if (request.jobDescription) body.append('jobDescription', request.jobDescription);
  return body;
}

export const aiToolsService = {
  async usage(): Promise<AiUsage> {
    const { data } = await http.get<unknown>('/ai/usage');
    return aiUsageSchema.parse(data);
  },
  async analyzeResume(request: ResumeAnalysisRequest): Promise<ResumeAnalysis> {
    const { data } = await http.post<unknown>('/ai/resume/analyses', toFormData(request), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return resumeAnalysisSchema.parse(data);
  },
  async latestResume(): Promise<LatestResumeAnalysis> {
    const { data } = await http.get<unknown>('/ai/resume/analyses/latest');
    return latestResumeAnalysisSchema.parse(data);
  },
  async startInterview(): Promise<InterviewSession> {
    const { data } = await http.post<unknown>('/ai/interviews');
    return interviewSessionSchema.parse(data);
  },
  async completeInterview(id: string, answers: InterviewAnswer[]): Promise<InterviewResult> {
    const { data } = await http.post<unknown>(`/ai/interviews/${id}/complete`, { answers });
    return interviewResultSchema.parse(data);
  },
  async discardInterview(id: string): Promise<void> {
    await http.delete(`/ai/interviews/${id}`);
  },
};
