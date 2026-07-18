/**
 * Reusable input formatting masks
 */

export const maskCNPJ = (value: string): string => {
  const clean = value.replace(/\D/g, '');
  return clean
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2')
    .substring(0, 18);
};

export const maskCPF = (value: string): string => {
  const clean = value.replace(/\D/g, '');
  return clean
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1-$2')
    .substring(0, 14);
};

export const maskPhone = (value: string): string => {
  const clean = value.replace(/\D/g, '');
  if (clean.length <= 10) {
    return clean
      .replace(/^(\d{2})(\d)/g, '($1) $2')
      .replace(/(\d{4})(\d)/g, '$1-$2')
      .substring(0, 14);
  }
  return clean
    .replace(/^(\d{2})(\d)/g, '($1) $2')
    .replace(/(\d{5})(\d)/g, '$1-$2')
    .substring(0, 15);
};

export const maskCEP = (value: string): string => {
  const clean = value.replace(/\D/g, '');
  return clean
    .replace(/(\d{5})(\d)/g, '$1-$2')
    .substring(0, 9);
};
