class PricingService {
  constructor(catalogClient) {
    this.catalogClient = catalogClient;
  }

  async calculateItemPrice(productId, quantity) {
    const product = await this.catalogClient.getProduct(productId);
    
    if (!product) {
      throw new Error(`Product ${productId} not found`);
    }

    const basePrice = product.price;
    let finalPrice = basePrice;

    // Apply quantity discounts
    if (quantity >= 10) {
      finalPrice *= 0.9; // 10% discount for bulk
    } else if (quantity >= 5) {
      finalPrice *= 0.95; // 5% discount
    }

    return {
      productId,
      productName: product.productName,
      basePrice,
      finalPrice,
      quantity,
      totalPrice: finalPrice * quantity,
      discount: basePrice - finalPrice
    };
  }

  async calculateCartTotal(cartItems) {
    const itemPrices = await Promise.all(
      cartItems.map(item => this.calculateItemPrice(item.productId, item.quantity))
    );

    const subtotal = itemPrices.reduce((sum, item) => sum + item.totalPrice, 0);
    const totalDiscount = itemPrices.reduce((sum, item) => sum + (item.discount * item.quantity), 0);
    const tax = subtotal * 0.1; // 10% VAT
    const deliveryFee = this.calculateDeliveryFee(subtotal);
    const total = subtotal + tax + deliveryFee;

    return {
      items: itemPrices,
      subtotal,
      tax,
      deliveryFee,
      totalDiscount,
      total,
      breakdown: {
        items: subtotal,
        tax,
        delivery: deliveryFee,
        discount: -totalDiscount
      }
    };
  }

  calculateDeliveryFee(subtotal) {
    // Free delivery for orders over 200k
    if (subtotal >= 200000) {
      return 0;
    }

    // Standard delivery fee
    return 20000; // 20k
  }

  async applyPromoCode(cartTotal, promoCode) {
    // Mock promo code validation
    const validPromoCodes = {
      'WELCOME10': { type: 'percentage', value: 10, minOrder: 0 },
      'FREESHIP': { type: 'fixed', value: 20000, minOrder: 100000 },
      'SAVE20': { type: 'percentage', value: 20, minOrder: 150000 }
    };

    const promo = validPromoCodes[promoCode];
    
    if (!promo) {
      throw new Error('Invalid promo code');
    }

    if (cartTotal.subtotal < promo.minOrder) {
      throw new Error(`Minimum order amount of ${promo.minOrder} required for this promo`);
    }

    let discount = 0;

    if (promo.type === 'percentage') {
      discount = cartTotal.subtotal * (promo.value / 100);
    } else if (promo.type === 'fixed') {
      discount = promo.value;
    }

    // Cap discount at 50% of subtotal
    discount = Math.min(discount, cartTotal.subtotal * 0.5);

    const finalTotal = Math.max(0, cartTotal.total - discount);

    return {
      ...cartTotal,
      promoDiscount: discount,
      total: finalTotal,
      appliedPromo: promoCode
    };
  }
}

module.exports = PricingService;