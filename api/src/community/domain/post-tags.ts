const fixedTags = ['duvida', 'conquista'] as const;

export function allowedTags(publishedCareerIds: readonly string[]): Set<string> {
  return new Set([...publishedCareerIds, ...fixedTags]);
}
