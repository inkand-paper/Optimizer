import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createCheckout } from "@lemonsqueezy/lemonsqueezy.js";
import { getTokenFromRequest } from "@/lib/auth";

import "@/lib/lemonsqueezy"; // Ensure setup runs

const checkoutSchema = z.object({
  plan: z.enum(['PRO', 'BUSINESS']),
});

export async function POST(req: NextRequest) {
  try {
    const decoded = await getTokenFromRequest(req);
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid plan selected' }, { status: 400 });
    }
    const { plan } = parsed.data;
    const storeId = process.env.LEMONSQUEEZY_STORE_ID;
    const variantId =
      plan === 'PRO'
        ? process.env.LEMONSQUEEZY_VARIANT_ID_PRO
        : process.env.LEMONSQUEEZY_VARIANT_ID_BUSINESS;

    if (!storeId || !variantId) {
      return NextResponse.json({ 
        error: 'Configuration Error', 
        message: 'LemonSqueezy Store ID or Variant ID is missing in server environment.' 
      }, { status: 500 });
    }

    // Create a checkout session
    const { data, error } = await createCheckout(storeId, variantId, {
      checkoutData: {
        email: decoded.email,
        custom: {
          userId: decoded.userId,
          plan: plan
        },
      },
      productOptions: {
        redirectUrl: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?payment=success`,
        receiptButtonText: 'Go to Dashboard',
      },
    });

    if (error) {
      throw error;
    }

    return NextResponse.json({ 
      success: true, 
      url: data?.data.attributes.url 
    });

  } catch (error: unknown) {
    console.error('Checkout error:', error);
    return NextResponse.json({ 
      error: 'Internal Server Error', 
      message: 'Failed to create checkout session.'
    }, { status: 500 });
  }
}
