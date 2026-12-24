/**
 * stripeService.ts
 * ============================================================================
 * Real Stripe Checkout & Payment Link Dispatcher for SutraFlow OS.
 *
 * Priority:
 * 1. Direct Stripe Payment Link from env (`VITE_STRIPE_LINK_*`) — works
 *    instantly on static Cloudflare Workers / Netlify with zero backend needed.
 * 2. Supabase Edge Function (`create-checkout-session`) when configured.
 * 3. Clean `intake-fallback` signal so UI opens the Audit / Concierge modal
 *    instead of silently faking a checkout.
 * ============================================================================
 */

import { isSupabaseConfigured, getSupabaseClient } from '../../lib/supabase';

export interface SubscriptionParams {
  priceId: string;
  tierId?: string;
  isYearly?: boolean;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutResult {
  redirected: boolean;
  mode: 'payment-link' | 'edge-function' | 'intake-fallback';
  url?: string;
}

export interface SubscriptionData {
  id: string;
  status: 'active' | 'canceled' | 'incomplete' | 'past_due';
  currentPeriodEnd: number;
  plan: {
    id: string;
    name: string;
    amount: number;
    interval: 'month' | 'year';
  };
}

const PAYMENT_LINK_ENV_MAP: Record<string, string | undefined> = {
  price_pro_monthly: import.meta.env.VITE_STRIPE_LINK_PRO_MONTHLY,
  price_pro_yearly: import.meta.env.VITE_STRIPE_LINK_PRO_YEARLY,
  price_team_monthly: import.meta.env.VITE_STRIPE_LINK_TEAM_MONTHLY,
  price_team_yearly: import.meta.env.VITE_STRIPE_LINK_TEAM_YEARLY,
  price_enterprise_monthly: import.meta.env.VITE_STRIPE_LINK_ENTERPRISE_MONTHLY,
  price_enterprise_yearly: import.meta.env.VITE_STRIPE_LINK_ENTERPRISE_YEARLY,
  price_audit_deposit: import.meta.env.VITE_STRIPE_LINK_AUDIT,
};

export function getStripePaymentLink(priceId: string): string | null {
  const raw = PAYMENT_LINK_ENV_MAP[priceId]?.trim();
  if (raw && raw.startsWith('https://')) {
    return raw;
  }
  return null;
}

export async function getCurrentSubscription(): Promise<SubscriptionData | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const client = getSupabaseClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user) return null;
    const { data } = await client
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();
    if (!data) return null;
    return {
      id: data.id,
      status: data.status || 'active',
      currentPeriodEnd: data.current_period_end ? new Date(data.current_period_end).getTime() : Date.now(),
      plan: {
        id: data.price_id || 'price_pro_monthly',
        name: data.plan_name || 'SutraFlow Pro',
        amount: data.amount || 2900,
        interval: data.interval || 'month',
      },
    };
  } catch {
    return null;
  }
}

export async function createSubscription(params: SubscriptionParams): Promise<CheckoutResult> {
  const { priceId, customerEmail, successUrl, cancelUrl } = params;

  // 1. Direct Stripe Payment Link (zero-backend, works immediately on sutraflow.us)
  const paymentLink = getStripePaymentLink(priceId);
  if (paymentLink && typeof window !== 'undefined') {
    const targetUrl = customerEmail
      ? `${paymentLink}${paymentLink.includes('?') ? '&' : '?'}prefilled_email=${encodeURIComponent(customerEmail)}`
      : paymentLink;
    window.location.assign(targetUrl);
    return { redirected: true, mode: 'payment-link', url: targetUrl };
  }

  // 2. Supabase Edge Function (`create-checkout-session`) only when explicitly enabled
  if (isSupabaseConfigured() && import.meta.env.VITE_ENABLE_STRIPE_EDGE === 'true') {
    try {
      const client = getSupabaseClient();
      const { data, error } = await client.functions.invoke('create-checkout-session', {
        body: { priceId, customerEmail, successUrl, cancelUrl },
      });
      if (!error && data?.url && typeof window !== 'undefined') {
        window.location.assign(data.url);
        return { redirected: true, mode: 'edge-function', url: data.url };
      }
    } catch {
      // Fall through to clean intake fallback
    }
  }

  // 3. Clean fallback so UI opens Audit/Onboarding modal rather than faking checkout
  return { redirected: false, mode: 'intake-fallback' };
}

export async function cancelSubscription(): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const client = getSupabaseClient();
  await client.functions.invoke('cancel-subscription');
}
