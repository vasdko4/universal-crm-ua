import QRCode from 'qrcode'

const NBU_QR_URL = 'https://bank.gov.ua/qr/'
/** The rules allow 331 bytes of data. */
const MAX_BYTES = 331

const byteLength = (s: string) => Buffer.byteLength(s, 'utf8')

/**
 * NBU QR payment link (the format Ukrainian banking apps scan to prefill a
 * transfer), version 002: the data lines in base64url after the NBU address.
 * The line after UCT is reserved and always empty; without it every field
 * below shifts and the app reads the IBAN as the name.
 */
export function buildIbanQrPayload(input: {
  recipientName: string
  iban: string
  amount: number
  edrpou?: string
  purpose: string
}): string {
  const lines = (purpose: string) =>
    [
      'BCD',
      '002',
      '1',
      'UCT',
      '',
      input.recipientName.slice(0, 70),
      input.iban.replace(/\s+/g, '').toUpperCase(),
      `UAH${input.amount.toFixed(2)}`,
      (input.edrpou ?? '').replace(/\s+/g, ''),
      '',
      '',
      purpose,
      '',
    ].join('\n')
  let purpose = input.purpose.slice(0, 140)
  while (purpose && byteLength(lines(purpose)) > MAX_BYTES) purpose = purpose.slice(0, -1)
  return NBU_QR_URL + Buffer.from(lines(purpose), 'utf8').toString('base64url')
}

export async function ibanQrDataUrl(input: {
  recipientName: string
  iban: string
  amount: number
  edrpou?: string
  purpose: string
}): Promise<string | null> {
  if (!input.iban.replace(/\s+/g, '') || !(input.amount > 0)) return null
  try {
    return await QRCode.toDataURL(buildIbanQrPayload(input), { margin: 1, width: 240 })
  } catch {
    return null
  }
}
