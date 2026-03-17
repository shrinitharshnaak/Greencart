// @desc Simulated Demo Checkout Session
// @route POST /api/payments/create-checkout-session
// @access Private
const createCheckoutSession = async (req, res) => {
  try {
    console.log('Payment - Creating DEMO checkout session for user:', req.user.id);
    const { cart } = req.body;
    
    if (!cart || !Array.isArray(cart) || cart.length === 0) {
      console.log('Payment - Error: Invalid cart');
      return res.status(400).json({ error: 'Cart is empty or invalid' });
    }

    // Simulate session creation delay
    await new Promise(resolve => setTimeout(resolve, 500));

    // Return a mock session ID
    const demoSessionId = `demo_ssn_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log('Payment - Demo Session created:', demoSessionId);
    
    // In a real app, we'd return a URL to redirect to Stripe. 
    // For demo, we just return the ID and success.
    res.json({ 
      id: demoSessionId,
      url: `http://localhost:3000/success?session_id=${demoSessionId}`,
      message: 'Demo Payment Initialized Successfully'
    });
  } catch (err) {
    console.error('Payment - Demo Error:', err.message);
    res.status(400).json({ error: err.message });
  }
};

module.exports = {
  createCheckoutSession
};
