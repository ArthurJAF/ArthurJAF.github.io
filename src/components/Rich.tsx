/** Texto com destaques: o que estiver entre ** vira <strong>. */
export function Rich({ text }: { text: string }) {
  return text.split('**').map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part))
}
