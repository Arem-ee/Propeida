import { createHmac, timingSafeEqual } from 'node:crypto'
import { siteUrl } from '@/lib/site-url'

const PAYSTACK_AMOUNT = 250000

const FETCH_TIMEOUT_MS = 15000

const VALID_PRODUCTS = [
  'putme_pro',
  'putme_pro_weekly',
  'putme_pro_yearly',
  'jamb_pro',
  'jamb_pro_weekly',
  'jamb_pro_yearly',
] as const

const PRODUCT_AMOUNTS: Record<string, number> = {
  putme_pro: 100000,
  putme_pro_weekly: 40000,
  putme_pro_yearly: 840000,
  jamb_pro: 150000,
  jamb_pro_weekly: 50000,
  jamb_pro_yearly: 250000, // JAMB season pass until 25 Mar 2027 (legacy product key)
}

/**
 * Fetch with a hard deadline that covers reading the body too: clearing the
 * abort timer as soon as headers arrive would let a stalled body hang forever.
 */
async function paystackFetch<T>(
  url: string,
  options: RequestInit,
  read: (response: Response) => Promise<T>,
): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const response = await fetch(url, { ...options, signal: controller.signal })
    return await read(response)
  } finally {
    clearTimeout(timeout)
  }
}

function getSecretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY
  if (!key) throw new Error('PAYSTACK_SECRET_KEY is not configured')
  return key
}

export function isValidProduct(product: string): product is typeof VALID_PRODUCTS[number] {
  return (VALID_PRODUCTS as readonly string[]).includes(product)
}

/**
 * Sanity check before granting entitlements: the paid amount must match the
 * product's NGN price (kobo), and the currency must be NGN. The amount the
 * buyer actually paid is re-fetched from Paystack at fulfillment time; the
 * product is validated separately. This is defense in depth against a
 * reference initialized for one product being spent on another.
 */
export function isPlausiblePayment(
  product: string,
  amount: number,
  currency: string | undefined,
): boolean {
  const expected = PRODUCT_AMOUNTS[product]
  if (expected == null) return false
  if (currency !== 'NGN') return false
  return amount >= expected
}

export async function initializeTransaction(email: string, userId: string, product: string = 'jamb_pro', idempotencyKey?: string) {
  const amount = PRODUCT_AMOUNTS[product] ?? PAYSTACK_AMOUNT
  const headers: Record<string, string> = {
    Authorization: `Bearer ${getSecretKey()}`,
    'Content-Type': 'application/json',
  }
  if (idempotencyKey) {
    headers['X-Paystack-Idempotency-Key'] = idempotencyKey
  }

  const data = await paystackFetch(
    'https://api.paystack.co/transaction/initialize',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email,
        amount,
        currency: 'NGN',
        metadata: { user_id: userId, product },
        callback_url: `${siteUrl()}/payment/callback`,
      }),
    },
    async (response) => {
      if (!response.ok) {
        throw new Error(`Paystack initialization failed with status ${response.status}`)
      }
      return response.json()
    },
  )

  if (!data.status) {
    throw new Error(data.message ?? 'Failed to initialize payment')
  }

  return {
    authorizationUrl: data.data.authorization_url,
    reference: data.data.reference,
    accessCode: data.data.access_code,
  }
}

export async function verifyTransaction(reference: string) {
  const data = await paystackFetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${getSecretKey()}`,
      },
    },
    async (response) => {
      if (!response.ok) {
        throw new Error(`Paystack verification failed with status ${response.status}`)
      }
      return response.json()
    },
  )

  if (!data.status) {
    throw new Error(data.message ?? 'Failed to verify transaction')
  }

  return {
    status: data.data.status as string,
    refunded: (data.data.refunded as boolean | undefined) ?? false,
    amount: data.data.amount as number,
    currency: data.data.currency as string,
    gatewayResponse: data.data.gateway_response as string,
    paidAt: data.data.paid_at as string | null,
    customerEmail: data.data.customer?.email as string | undefined,
    userId: data.data.metadata?.user_id as string | undefined,
    product: data.data.metadata?.product as string | undefined,
  }
}

export function verifyWebhookSignature(body: string, signature: string): boolean {
  const key = getSecretKey()
  const hash = createHmac('sha512', key)
    .update(body)
    .digest('hex')
  const expected = Buffer.from(hash, 'utf8')
  const actual = Buffer.from(signature, 'utf8')
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
