import type { Device } from '@/entities/account/index.ts';
import { PHONE, useMedia } from '@/shared/lib/index.ts';

export const useDevice = (): Device => (useMedia(PHONE) ? 'phone' : 'desktop');
