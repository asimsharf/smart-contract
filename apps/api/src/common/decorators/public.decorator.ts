/**
 * ChainLaunch API — Public Route Decorator
 * Marks routes that bypass JWT auth.
 */

import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
