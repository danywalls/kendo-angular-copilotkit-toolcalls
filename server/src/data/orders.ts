export interface OrderRecord {
  orderId: string;
  customerName: string;
  itemName: string;
  amountUsd: number;
  deliveredDaysAgo: number;
  status: 'Delivered' | 'Refunded';
  returnWindowDays: number;
}

const SAMPLE_ORDERS: OrderRecord[] = [
  {
    orderId: 'ORD-1042',
    customerName: 'Elena Navarro',
    itemName: 'Noise-Cancelling Headphones Pro',
    amountUsd: 249,
    deliveredDaysAgo: 6,
    status: 'Delivered',
    returnWindowDays: 30,
  },
  {
    orderId: 'ORD-1089',
    customerName: 'Marco Silva',
    itemName: 'Mechanical Keyboard 75%',
    amountUsd: 169,
    deliveredDaysAgo: 45,
    status: 'Delivered',
    returnWindowDays: 30,
  },
  {
    orderId: 'ORD-1095',
    customerName: 'Sofia Chen',
    itemName: 'USB-C Travel Dock',
    amountUsd: 89,
    deliveredDaysAgo: 12,
    status: 'Delivered',
    returnWindowDays: 30,
  },
];

export function findOrderById(orderId: string): OrderRecord | undefined {
  const normalized = orderId.trim().toUpperCase();
  return SAMPLE_ORDERS.find((order) => order.orderId === normalized);
}

export function evaluateReturnPolicy(order: OrderRecord): {
  eligible: boolean;
  reason: string;
  maxRefundAmount: number;
} {
  if (order.status === 'Refunded') {
    return {
      eligible: false,
      reason: `Order ${order.orderId} has already been refunded.`,
      maxRefundAmount: 0,
    };
  }

  if (order.deliveredDaysAgo > order.returnWindowDays) {
    return {
      eligible: false,
      reason: `Delivered ${order.deliveredDaysAgo} days ago, outside the ${order.returnWindowDays}-day return window.`,
      maxRefundAmount: 0,
    };
  }

  return {
    eligible: true,
    reason: `Delivered ${order.deliveredDaysAgo} days ago, within the ${order.returnWindowDays}-day return window.`,
    maxRefundAmount: order.amountUsd,
  };
}
