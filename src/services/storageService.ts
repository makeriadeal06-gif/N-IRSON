export const storageService = {
  async uploadFile(file: File, path: string): Promise<{ url: string; name: string; size: string }> {
    // Simulated upload processing
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const sizeInKB = (file.size / 1024).toFixed(1);
    const sizeStr = parseFloat(sizeInKB) > 1024 
      ? `${(parseFloat(sizeInKB) / 1024).toFixed(1)} MB` 
      : `${sizeInKB} KB`;

    return {
      url: `https://gxservices.storage.mock/${path}/${file.name}`,
      name: file.name,
      size: sizeStr
    };
  },

  async downloadFile(url: string, fileName: string): Promise<void> {
    console.log(`Iniciando download simulado de: ${fileName} de ${url}`);
    
    // Simulate user-facing alert/notification that download started
    return new Promise(resolve => {
      setTimeout(() => {
        const link = document.createElement('a');
        link.href = '#';
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        resolve();
      }, 500);
    });
  },

  async deleteFile(url: string): Promise<boolean> {
    console.log(`Deletando arquivo: ${url}`);
    return true;
  }
};
