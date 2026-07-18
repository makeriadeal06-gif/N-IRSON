import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Safely initialize Supabase client if credentials exist
export const supabase = (supabaseUrl && supabaseAnonKey) 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

export const supabaseStorageService = {
  /**
   * Returns the underlying Supabase Client instance
   */
  getClient() {
    return supabase;
  },

  /**
   * Helper to retrieve public URLs for assets inside a storage bucket
   * @param bucketName The name of the bucket
   * @param path The path of the file inside the bucket
   */
  getPublicUrl(bucketName: string, path: string): string {
    if (!supabase) {
      console.warn('Supabase: cliente não inicializado.');
      return '';
    }
    const { data } = supabase.storage.from(bucketName).getPublicUrl(path);
    return data.publicUrl || '';
  },

  /**
   * Simple validation function to verify Supabase Storage initialization
   */
  async validateConnection(): Promise<boolean> {
    try {
      if (!supabaseUrl || !supabaseAnonKey || !supabase) {
        console.warn('Supabase: Variáveis de ambiente obrigatórias ausentes ou cliente não instanciado.');
        return false;
      }
      
      // Query list of buckets as a passive connection verification check
      const { data, error } = await supabase.storage.listBuckets();
      if (error) {
        console.warn('Supabase Storage: listBuckets retornou erro:', error.message);
        // If we reached Supabase and got an error payload, the connection works (but credentials might be incorrect)
        return error.status !== undefined;
      }
      return !!data;
    } catch (error) {
      console.error('Falha de validação do Supabase Storage:', error);
      return false;
    }
  }
};
