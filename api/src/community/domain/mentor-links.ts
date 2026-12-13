export interface MentorLink {
  kind: 'linkedin' | 'github';
  handle: string;
}

const linkedinPrefix = /^(https?:\/\/)?(www\.)?linkedin\.com\/in\//i;

function linkedinHandle(address: string): string {
  return address.trim().replace(linkedinPrefix, '').replace(/\/+$/, '');
}

export function mentorLinks(
  connections: { linkedin: string | null; github: string | null },
  privacy: { showLinkedin: boolean; showGithub: boolean },
): MentorLink[] {
  const links: MentorLink[] = [];
  if (connections.linkedin && privacy.showLinkedin) {
    links.push({ kind: 'linkedin', handle: linkedinHandle(connections.linkedin) });
  }
  if (connections.github && privacy.showGithub) {
    links.push({ kind: 'github', handle: connections.github });
  }
  return links;
}
