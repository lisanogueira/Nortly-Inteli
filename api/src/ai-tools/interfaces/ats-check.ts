export interface AtsCheck {
  id: 'email' | 'phone' | 'sections' | 'length';
  ok: boolean;
  message: string;
}
