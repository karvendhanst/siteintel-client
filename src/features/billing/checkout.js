let loading;
export function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!loading) loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    const fail = () => {
      script.remove();
      loading = null;
      reject(new Error('Unable to load Razorpay. Check your connection and try again.'));
    };
    const timer = setTimeout(fail, 15000);
    script.onload = () => {
      clearTimeout(timer);
      if (window.Razorpay) resolve();
      else fail();
    };
    script.onerror = () => { clearTimeout(timer); fail(); };
    document.head.appendChild(script);
  });
  return loading;
}

export function openCheckout(order, product, expectedMode) {
  if (!['test', 'live'].includes(expectedMode) || order.mode !== expectedMode ||
      !order.key?.startsWith('rzp_' + expectedMode + '_') || !/^order_[a-zA-Z0-9]+$/.test(order.order_id)) {
    throw new Error('Checkout configuration changed. Refresh before paying.');
  }
  if (order.amount !== product.amountPaise || order.currency !== product.currency) {
    throw new Error('Price changed. Refresh the offers before paying.');
  }
  return new Promise(resolve => {
    new window.Razorpay({
      key: order.key, order_id: order.order_id, amount: order.amount,
      currency: order.currency, name: order.name, description: order.description,
      handler: ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) =>
        resolve({ razorpay_order_id, razorpay_payment_id, razorpay_signature }),
      modal: { ondismiss: () => resolve(null) },
    }).open();
  });
}

export const money = paise => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', trailingZeroDisplay: 'stripIfInteger',
}).format(paise / 100);

export function receipt(row) {
  const lines = [
    'SiteIntel | Payment receipt',
    'Product: ' + row.product.name,
    'Amount: INR ' + (row.product.amountPaise / 100).toFixed(2),
    'Status: ' + row.state,
    'Razorpay payment: ' + row.paymentId,
    'Order: ' + row.providerId,
  ];
  if (row.paidAt) lines.push('Paid: ' + row.paidAt);
  if (row.refundedAt) lines.push('Refunded: ' + row.refundedAt);
  return lines.join('\n');
}
