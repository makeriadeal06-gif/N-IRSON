import { validateFirebaseConnection } from './firebase';
import { cloudinaryService } from './cloudinary';
import { supabaseStorageService } from './supabase';
import { resendService } from './resend';

export interface InfrastructureStatus {
  firebase: boolean;
  cloudinary: boolean;
  supabase: boolean;
  resend: boolean;
}

/**
 * Aggregator service to perform base diagnostics on all external integrations.
 * Ensures services are configured correctly and reachable.
 */
export const infrastructureService = {
  /**
   * Run initial setup healthchecks for all external service modules
   */
  async runHealthchecks(): Promise<InfrastructureStatus> {
    const [firebaseOk, cloudinaryOk, supabaseOk, resendOk] = await Promise.all([
      validateFirebaseConnection(),
      cloudinaryService.validateConnection(),
      supabaseStorageService.validateConnection(),
      resendService.validateConnection(),
    ]);

    return {
      firebase: firebaseOk,
      cloudinary: cloudinaryOk,
      supabase: supabaseOk,
      resend: resendOk,
    };
  }
};
