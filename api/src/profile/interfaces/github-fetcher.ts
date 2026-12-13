export type GithubFetcher = (url: string, init: RequestInit) => Promise<Response>;

export const GITHUB_FETCHER = Symbol('GITHUB_FETCHER');
