/**
 * The customer roster. Files are produced by scripts/prepare-assets.mjs, which
 * keys the solid white background out of the supplied art — see that script.
 */
export interface Customer {
  src: string;
  alt: string;
  /**
   * Drawn height as a fraction of the customer column. The two boys are children
   * and should read as shorter than the adults; the source crops are all roughly
   * full-body, so this is the only thing conveying it.
   */
  height: number;
}

export const CUSTOMERS: Customer[] = [
  { src: '/characters/man-brown-vest.webp', alt: 'A man in a brown waistcoat', height: 1 },
  { src: '/characters/man-green-vest.webp', alt: 'A man in a green waistcoat', height: 0.98 },
  { src: '/characters/woman-red-sari.webp', alt: 'A woman in a red sari', height: 0.99 },
  { src: '/characters/boy-light-blue.webp', alt: 'A boy in a light blue kurta', height: 0.84 },
  { src: '/characters/boy-yellow-tee.webp', alt: 'A boy in a yellow t-shirt', height: 0.82 },
];

/** Next customer, never the same one twice in a row. */
export function nextCustomerIndex(current: number): number {
  if (CUSTOMERS.length < 2) return 0;
  let i = current;
  while (i === current) i = Math.floor(Math.random() * CUSTOMERS.length);
  return i;
}
