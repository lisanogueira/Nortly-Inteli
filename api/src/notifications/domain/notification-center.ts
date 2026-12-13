export interface CenterRow {
  id: string;
  kind: 'streak' | 'community' | 'room' | 'stage' | 'mentorship';
  title: string;
  body: string;
  createdAt: Date;
  readAt: Date | null;
}

export interface CenterView {
  items: {
    id: string;
    kind: CenterRow['kind'];
    title: string;
    body: string;
    createdAt: string;
    read: boolean;
  }[];
}

export function notificationCenter(rows: readonly CenterRow[]): CenterView {
  return {
    items: rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      body: row.body,
      createdAt: row.createdAt.toISOString(),
      read: row.readAt !== null,
    })),
  };
}
