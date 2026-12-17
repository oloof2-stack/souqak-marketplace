import { API_BASE_URL } from './api';
export async function uploadProductImage(token: string, file: File): Promise<string> {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 3*1024*1024 || !file.size) throw new Error('اختر صورة JPG أو PNG أو WebP لا تتجاوز 3 MB');
  const body = new FormData(); body.append('file', file);
  const response = await fetch(`${API_BASE_URL}/products/images`, {method:'POST', headers:{Authorization:`Bearer ${token}`}, body});
  const data = await response.json();
  if (!response.ok || typeof data.url !== 'string') throw new Error(typeof data.message === 'string' ? data.message : 'Image upload failed');
  return data.url;
}
