import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Prices live here, on the server. The browser only says what was chosen,
// never what it costs. Keep these in step with the prices shown on the site.
const PRICES = {
  'Provocative': { 30: 80, 50: 150 },
  'Elusive': { 30: 80, 50: 150 },
  'Apparition': { 30: 80, 50: 150 },
  'Desert Apparition': { 30: 80, 50: 150 },
};

function toLineItem(item) {
  const sizes = Object.hasOwn(PRICES, item?.name) ? PRICES[item.name] : null;
  const size = String(item?.size);
  const quantity = Number(item?.quantity);

  if (!sizes || !Object.hasOwn(sizes, size)) return null;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) return null;

  return {
    price_data: {
      currency: 'usd',
      product_data: { name: `${item.name} — ${size}mL` },
      unit_amount: sizes[size] * 100,
    },
    quantity,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).end('Method Not Allowed');
  }

  const cart = req.body?.cart;
  const line_items = Array.isArray(cart) ? cart.map(toLineItem) : [];

  if (line_items.length === 0 || line_items.includes(null)) {
    return res.status(400).json({ error: 'Something in the cart is no longer available.' });
  }

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items,
      mode: 'payment',
      shipping_options: [{ shipping_rate: 'shr_1SqcXACoBlY1hiCREwrOAoOB' }],
      allow_promotion_codes: true,
      shipping_address_collection: { allowed_countries: ['US'] },
      success_url: `${req.headers.origin}/?success=true`,
      cancel_url: `${req.headers.origin}/?canceled=true`,
    });

    res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('STRIPE ERROR:', err);
    res.status(500).json({ error: 'Checkout is unavailable right now.' });
  }
}
