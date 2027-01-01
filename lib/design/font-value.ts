/** How a theme names an uploaded font, see OWN_FONT in fields.ts. */
export const fontValue = ({ id, variable }: { id: number; variable: boolean }) => `own:${id}${variable ? 'v' : ''}`
