const UPI_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,64}$/;

function isValidUpiId(upiId) {
  if (!upiId) return true; // optional field
  return UPI_REGEX.test(String(upiId).trim());
}

/**
 * Generates a standard NPCI UPI deep link.
 * IMPORTANT: Opening this link does NOT verify whether the payment succeeded.
 */
function buildUpiLink({ upiId, payeeName, amount, note }) {
  const cleanId = String(upiId || '').trim();
  const numericAmount = Number(amount);

  if (!cleanId || !UPI_REGEX.test(cleanId) || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    return null;
  }

  const params = new URLSearchParams({
    pa: cleanId,
    pn: String(payeeName || 'Member').trim().slice(0, 60),
    am: numericAmount.toFixed(2),
    cu: 'INR',
    tn: String(note || 'Smart Expense Settlement').trim().slice(0, 80),
  });

  return `upi://pay?${params.toString()}`;
}

module.exports = {
  isValidUpiId,
  buildUpiLink,
};
