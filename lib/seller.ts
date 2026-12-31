/** Seller identity printed for buyers. The street address comes from SELLER_ADDRESS. */
export function seller() {
  return {
    name: process.env.SELLER_NAME?.trim() || 'Chirveda Tech',
    address: process.env.SELLER_ADDRESS?.trim() || '',
    state: process.env.SELLER_STATE?.trim() || '',
    gstin: process.env.SELLER_GSTIN?.trim() || '',
  }
}
