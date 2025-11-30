class GetCartQuery {
  constructor(userId) {
    this.userId = userId;
    
    if (!this.userId) {
      throw new Error('User ID is required');
    }
  }
}

class GetCartQueryHandler {
  constructor(cartRepository, pricingService) {
    this.cartRepository = cartRepository;
    this.pricingService = pricingService;
  }

  async execute(query) {
    const cart = await this.cartRepository.findByUserId(query.userId);
    
    if (!cart || cart.isEmpty()) {
      return {
        cart: null,
        isEmpty: true,
        message: 'Cart is empty'
      };
    }

    // Calculate current prices
    const pricing = await this.pricingService.calculateCartTotal(cart.items);

    return {
      cart: {
        ...cart.toJSON(),
        pricing
      },
      isEmpty: false
    };
  }
}

module.exports = { GetCartQuery, GetCartQueryHandler };