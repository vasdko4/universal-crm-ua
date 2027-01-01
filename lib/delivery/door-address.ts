/** An address to the door as one line of an order: "вул. Хрещатик, буд. 1, кв. 5". */
export type DoorAddress = { street: string; house: string; flat: string }

export function formatDoorAddress({ street, house, flat }: DoorAddress): string {
  return [street.trim(), house.trim() && `буд. ${house.trim()}`, flat.trim()].filter(Boolean).join(', ')
}

export function parseDoorAddress(text: string): DoorAddress {
  const at = /,\s*(?:буд\.?|будинок|дом|д\.)\s*([^,]+)/i.exec(text)
  if (at) return { street: text.slice(0, at.index).trim(), house: at[1].trim(), flat: text.slice(at.index + at[0].length).replace(/^[,\s]+/, '') }
  // Typed by a manager: "Хрещатик 1, кв. 5" or "Хрещатик, 1".
  const loose = /^(.*?\D)[,\s]+(\d+[^\s,]*)(?:,\s*(.*))?$/.exec(text.trim())
  return loose
    ? { street: loose[1].replace(/[,\s]+$/, ''), house: loose[2], flat: loose[3] ?? '' }
    : { street: text.trim(), house: '', flat: '' }
}
