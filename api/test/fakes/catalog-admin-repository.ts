import type { CareerAdminRecord, CatalogAdminRepository, NewCareer } from '../../src/content';

export class FakeCatalogAdminRepository implements CatalogAdminRepository {
  readonly careers: CareerAdminRecord[] = [];
  readonly revisionCounts = new Map<string, number>();

  nextPosition(): Promise<number> {
    return Promise.resolve(Math.max(0, ...this.careers.map((career) => career.position)) + 1);
  }

  create(_tx: unknown, career: NewCareer): Promise<void> {
    this.careers.push({
      id: career.id,
      name: career.name,
      published: false,
      position: career.position,
      currentRevision: null,
      enrolledCount: 0,
      openDrafts: 0,
    });
    return Promise.resolve();
  }

  setPublished(_tx: unknown, careerId: string, published: boolean): Promise<boolean> {
    const career = this.careers.find((entry) => entry.id === careerId);
    if (!career || career.published === published) return Promise.resolve(false);
    career.published = published;
    return Promise.resolve(true);
  }

  listCareers(): Promise<CareerAdminRecord[]> {
    return Promise.resolve([...this.careers].sort((a, b) => a.position - b.position));
  }

  findCareer(_tx: unknown, careerId: string): Promise<CareerAdminRecord | null> {
    return Promise.resolve(this.careers.find((career) => career.id === careerId) ?? null);
  }

  enrollmentsByRevision(): Promise<Map<string, number>> {
    return Promise.resolve(new Map(this.revisionCounts));
  }
}
