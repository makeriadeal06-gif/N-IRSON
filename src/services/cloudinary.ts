export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret?: string;
  uploadPreset?: string;
}

export const cloudinaryConfig: CloudinaryConfig = {
  cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '',
  apiKey: import.meta.env.VITE_CLOUDINARY_API_KEY || '',
  apiSecret: import.meta.env.VITE_CLOUDINARY_API_SECRET || '',
  uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'gx-services',
};

export const cloudinaryService = {
  /**
   * Returns the current Cloudinary configuration
   */
  getConfig(): CloudinaryConfig {
    return cloudinaryConfig;
  },

  /**
   * Helper to generate a secure asset delivery URL
   * @param publicId The public ID of the uploaded asset
   * @param options Transformation parameters
   */
  getSecureUrl(publicId: string, options: { width?: number; height?: number; crop?: string } = {}): string {
    if (!cloudinaryConfig.cloudName) {
      console.warn('Cloudinary: cloudName não configurado.');
      return '';
    }
    const transformations: string[] = [];
    if (options.width) transformations.push(`w_${options.width}`);
    if (options.height) transformations.push(`h_${options.height}`);
    if (options.crop) transformations.push(`c_${options.crop}`);
    
    const transformString = transformations.length > 0 ? transformations.join(',') + '/' : '';
    return `https://res.cloudinary.com/${cloudinaryConfig.cloudName}/image/upload/${transformString}${publicId}`;
  },

  /**
   * Lightweight connection check for Cloudinary initialization.
   * Confirms that variables are present and check if endpoint responds.
   */
  async validateConnection(): Promise<boolean> {
    try {
      if (!cloudinaryConfig.cloudName || !cloudinaryConfig.apiKey) {
        console.warn('Cloudinary: Variáveis de ambiente obrigatórias ausentes.');
        return false;
      }
      // Simple head check to see if the server returns a valid response
      const response = await fetch(`https://res.cloudinary.com/${cloudinaryConfig.cloudName}/image/upload/sample.jpg`, {
        method: 'HEAD'
      });
      // sample.jpg might be 404, but if we connected successfully to res.cloudinary.com it is active
      return response.status < 500;
    } catch (error) {
      console.error('Falha de validação do Cloudinary:', error);
      return false;
    }
  },

  /**
   * Realiza o upload de uma imagem diretamente para o Cloudinary a partir do cliente.
   * Se o uploadPreset estiver disponível (como o do usuário 'gx-services'), realizamos um upload
   * não-assinado (unsigned) direto, que é o padrão mais seguro e livre de erros de fuso horário/assinatura.
   * Caso contrário, se apiKey e apiSecret estiverem presentes, fazemos um upload assinado.
   */
  async uploadImage(file: File | Blob, preset?: string): Promise<string> {
    const { cloudName, apiKey, apiSecret, uploadPreset } = cloudinaryConfig;
    if (!cloudName) {
      throw new Error('Cloudinary: "cloudName" não está configurado nas variáveis de ambiente.');
    }

    const activePreset = preset || uploadPreset || 'gx-services';

    const formData = new FormData();
    formData.append('file', file);

    if (activePreset) {
      formData.append('upload_preset', activePreset);
    } else if (apiKey && apiSecret) {
      const timestamp = Math.round(Date.now() / 1000).toString();
      const signatureString = `timestamp=${timestamp}${apiSecret}`;
      
      const utf8 = new TextEncoder().encode(signatureString);
      const hashBuffer = await crypto.subtle.digest('SHA-1', utf8);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

      formData.append('api_key', apiKey);
      formData.append('timestamp', timestamp);
      formData.append('signature', signature);
    } else {
      throw new Error('Cloudinary: Defina "uploadPreset" ou as credenciais "apiKey" / "apiSecret" para realizar o upload.');
    }

    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData?.error?.message || 'Falha ao enviar arquivo para o Cloudinary.');
    }

    const data = await response.json();
    return data.secure_url;
  },

  /**
   * Realiza o upload de qualquer arquivo (imagens, PDFs ou relatórios) diretamente para o Cloudinary.
   */
  async uploadFile(file: File | Blob, preset?: string): Promise<string> {
    return this.uploadImage(file, preset);
  }
};
