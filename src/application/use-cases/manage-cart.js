class ManageCartUseCase {
  constructor(cartRepository, catalogClient, pricingService) {
    this.cartRepository = cartRepository;
    this.catalogClient = catalogClient;
    this.pricingService = pricingService;
  }

  async execute(command) {
    const { userId, action, productId, quantity, specialInstructions } = command;

    let cart = await this.cartRepository.findByUserId(userId);
    
    if (!cart) {
      const Cart = require('../domain/entities/cart-entity');
      cart = new Cart({ userId });
      await this.cartRepository.save(cart);
    }

    switch (action) {
      case 'ADD_ITEM':
        return await this.addItemToCart(cart, productId, quantity, specialInstructions);
      
      case 'UPDATE_ITEM':
        return await this.updateCartItem(cart, productId, quantity, specialInstructions);
      
      case 'REMOVE_ITEM':
        return await this.removeItemFromCart(cart, productId);
      
      case 'CLEAR_CART':
        return await this.clearCart(cart);
      
      case 'GET_CART':
        return await this.getCart(cart);
      
      default:
        throw new Error('Invalid action');
    }
  }

  async addItemToCart(cart, productId, quantity = 1, specialInstructions = '') {
    // Get product details
    const product = await this.catalogClient.getProduct(productId);
    
    if (!product) {
      throw new Error('Product not found');
    }

    if (!product.isAvailable) {
      throw new Error('Product is not available');
    }

    // Check inventory
    if (product.inventory < quantity) {
      throw new Error(`Insufficient inventory. Available: ${product.inventory}`);
    }

    // Add item to cart
    cart.addItem(productId, product.productName, product.price, quantity, specialInstructions);

    // Save cart
    await this.cartRepository.update(cart);

    return cart.toJSON();
  }

  async updateCartItem(cart, productId, quantity, specialInstructions = '') {
    const item = cart.getItem(productId);
    
    if (!item) {
      throw new Error('Item not found in cart');
    }

    // Get current product info
    const product = await this.catalogClient.getProduct(productId);
    
    if (!product.isAvailable) {
      throw new Error('Product is no longer available');
    }

    if (product.inventory < quantity) {
      throw new Error(`Insufficient inventory. Available: ${product.inventory}`);
    }

    // Update item
    if (quantity !== undefined) {
      cart.updateItemQuantity(productId, quantity);
    }

    if (specialInstructions !== undefined) {
      item.updateSpecialInstructions(specialInstructions);
    }

    // Update price if changed
    if (product.price !== item.unitPrice) {
      item.updateUnitPrice(product.price);
    }

    await this.cartRepository.update(cart);

    return cart.toJSON();
  }

  async removeItemFromCart(cart, productId) {
    cart.removeItem(productId);
    await this.cartRepository.update(cart);
    return cart.toJSON();
  }

  async clearCart(cart) {
    cart.clear();
    await this.cartRepository.update(cart);
    return cart.toJSON();
  }

  async getCart(cart) {
    // Calculate current prices and totals
    const cartWithCurrentPrices = await this.pricingService.calculateCartTotal(cart.items);
    
    return {
      ...cart.toJSON(),
      pricing: cartWithCurrentPrices
    };
  }
}

module.exports = ManageCartUseCase;