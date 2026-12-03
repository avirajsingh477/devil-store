import { env } from '../env.js'
import { ApiError } from '../http/errors.js'
import { getFamGateway, isFamCheckoutReady } from './famConfig.js'

/**
 * Payment adapter contract.
 *
 * A provider may only be offered when its server-side credentials are actually
 * configured. Nothing in this project simulates a successful payment: orders
 * stay PENDING_PAYMENT until a provider webhook or an authorised administrator
 * confirms the money arrived.
 */
export type PaymentProvider = {
  id: string
  label: string
  description: string
  /** Rendered at checkout for providers that need offline payment. */
  instructions?: string
  enabled: boolean
  kind: 'offline' | 'redirect' | 'integrated'
}

function manualProvider(): PaymentProvider {
  return {
    id: 'manual',
    label: 'Bank transfer or crypto',
    description: 'Place the order, pay with the reference we give you, and our team confirms it.',
    instructions: env.payments.manualInstructions,
    enabled: env.payments.provider === 'manual',
    kind: 'offline',
  }
}

function famProvider(ready: boolean): PaymentProvider {
  return {
    id: 'fam',
    label: 'FAM Gateway — UPI',
    description: 'Pay in INR on FAM Gateway’s hosted UPI checkout. Your order is marked paid only after the gateway confirms it.',
    enabled: ready,
    kind: 'redirect',
  }
}

export async function availableProviders(): Promise<PaymentProvider[]> {
  const fam = await getFamGateway()
  return [manualProvider(), famProvider(isFamCheckoutReady(fam))].filter((provider) => provider.enabled)
}

export async function availableProvidersForCheckout(): Promise<PaymentProvider[]> {
  return availableProviders()
}

export async function resolveProvider(id: string): Promise<PaymentProvider> {
  const providers = await availableProviders()
  const provider = providers.find((candidate) => candidate.id === id)
  if (!provider || !provider.enabled) {
    throw new ApiError(400, 'That payment method is not available right now.', 'payment_unavailable')
  }
  return provider
}

/**
 * Extension point for future hosted gateways.
 * Implement create → redirect URL, then confirm only from a verified webhook.
 */
export type HostedPaymentIntent = { redirectUrl: string; providerRef: string }
