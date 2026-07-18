import { Resend } from 'resend';

const apiKey = import.meta.env.VITE_RESEND_API_KEY || '';

// Safely initialize Resend client if API key is provided
export const resendClient = apiKey ? new Resend(apiKey) : null;

export const resendService = {
  /**
   * Returns the underlying Resend client instance
   */
  getClient() {
    return resendClient;
  },

  /**
   * Simple validation function to verify Resend configuration and credentials format
   */
  async validateConnection(): Promise<boolean> {
    try {
      if (!apiKey) {
        console.warn('Resend: Variável VITE_RESEND_API_KEY ausente.');
        return false;
      }
      // Simple structural key verification (must start with re_ and be sufficiently long)
      const isValidFormat = apiKey.startsWith('re_') && apiKey.length > 10;
      return isValidFormat;
    } catch (error) {
      console.error('Falha de validação do Resend:', error);
      return false;
    }
  }
};
