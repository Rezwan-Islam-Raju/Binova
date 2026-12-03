import { clearToken } from '@/lib/auth-storage';
import { clearStoredCompany } from '@/lib/company-storage';

export function clearDemoWorkspace() {
  clearToken();
  clearStoredCompany();
}
