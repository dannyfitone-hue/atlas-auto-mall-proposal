const Stripe = require('stripe');

exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }
  try {
    const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
    const body = JSON.parse(event.body || '{}');
    const { packageName, basePrice, addons = [], projectType, client = {} } = body;
    const origin = event.headers.origin || event.headers.Origin || process.env.URL || '';
    const lineItems = [
      {
        price_data: {
          currency: 'usd',
          product_data: {
            name: packageName || 'Atlas Auto Mall Grand Opening Photo + Video Package',
            description: '3 hours photo + video coverage for grand opening event'
          },
          unit_amount: Math.round(Number(basePrice || 2850) * 100)
        },
        quantity: 1
      },
      ...addons.map(addon => ({
        price_data: {
          currency: 'usd',
          product_data: { name: addon.name },
          unit_amount: Math.round(Number(addon.price) * 100)
        },
        quantity: 1
      }))
    ];
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: client.email || undefined,
      line_items: lineItems,
      success_url: `${origin}/?success=true`,
      cancel_url: `${origin}/#checkout`,
      metadata: {
        projectType: projectType || '',
        packageName: packageName || '',
        clientName: client.name || '',
        clientPhone: client.phone || '',
        clientEmail: client.email || '',
        eventDate: client.eventDate || 'May 16',
        notes: client.notes || '',
        selectedAddons: addons.map(a => a.name).join(', ')
      }
    });
    return { statusCode: 200, body: JSON.stringify({ url: session.url }) };
  } catch (error) {
    return { statusCode: 500, body: JSON.stringify({ error: error.message }) };
  }
};
