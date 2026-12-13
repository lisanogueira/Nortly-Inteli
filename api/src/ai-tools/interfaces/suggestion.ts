export interface Suggestion {
  id: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  body: string;
}
