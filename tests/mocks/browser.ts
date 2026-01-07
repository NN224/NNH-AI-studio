import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

/**
 * MSW Browser Worker for Storybook and browser testing
 * 
 * Usage in Storybook:
 * ```ts
 * import { worker } from '@/tests/mocks/browser';
 * 
 * worker.start();
 * ```
 */
export const worker = setupWorker(...handlers)
