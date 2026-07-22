export interface PixGenerationParams {
  pixKey: string;
  receiverName: string;
  amount: number;
  description: string;
  orderId: string;
  city?: string;
  pixKeyType?: string;
}

export interface PixGenerated {
  payload: string;
  qrCodeUrl: string;
  copyPaste: string;
}

function emvField(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

function calculateCRC16(data: string): string {
  let crc = 0xFFFF;
  const polynomial = 0x1021;
  for (let i = 0; i < data.length; i++) {
    const charCode = data.charCodeAt(i);
    crc ^= charCode << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = (crc << 1) ^ polynomial;
      } else {
        crc = crc << 1;
      }
      crc &= 0xFFFF;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function generatePixPayload(params: PixGenerationParams): PixGenerated {
  const { pixKey, receiverName, amount, description, orderId, city } = params;
  const gui = 'BR.GOV.BCB.PIX';
  const txid = orderId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 25);
  const amountStr = amount.toFixed(2);
  const merchantCity = (city || 'SAO PAULO').slice(0, 15);
  const merchantNameClean = receiverName
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .slice(0, 25);

  const merchantAccountInfo =
    emvField('00', gui) +
    emvField('01', pixKey);

  const additionalData =
    emvField('05', txid);

  let payload =
    emvField('00', '01') +
    emvField('26', merchantAccountInfo) +
    emvField('52', '0000') +
    emvField('53', '986') +
    emvField('54', amountStr) +
    emvField('58', 'BR') +
    emvField('59', merchantNameClean) +
    emvField('60', merchantCity) +
    emvField('62', additionalData);

  const crc = calculateCRC16(payload + '6304');
  payload += '6304' + crc.toUpperCase();

  return {
    payload,
    qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(payload)}`,
    copyPaste: payload,
  };
}
