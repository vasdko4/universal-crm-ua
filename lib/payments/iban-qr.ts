import QRCode from 'qrcode'

/**
 * NBU QR payment payload (the format Ukrainian banking apps scan to
 * prefill a transfer): BCD header, version 002, UTF-8, UCT function,
 * recipient, IBAN, amount, recipient code, purpose.
 */
export function buildIbanQrPayload(input: {
  recipientName: string
  iban: string
  amount: number
  edrpou?: string
  purpose: string
}): string {
  const iban = input.iban.replace(/\s+/g, '').toUpperCase()
  return [
    'BCD',
    '002',
    '1',
    'UCT',
    input.recipientName.slice(0, 70),
    iban,
    `UAH${input.amount.toFixed(2)}`,
    (input.edrpou ?? '').replace(/\s+/g, ''),
    '',
    '',
    input.purpose.slice(0, 140),
    '',
  ].join('\n')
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
