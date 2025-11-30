class CartService {
  constructor({ cartRepository, cartItemRepository }) {
    this.cartRepository = cartRepository;
    this.cartItemRepository = cartItemRepository;
  }

  async getCart(userId) {
    try {
      let cart = await this.cartRepository.findByUserId(userId);
      
      if (!cart) {
        // Create new cart if doesn't exist
        const Cart = require('../../domain/entities/cart-entity');
        cart = new Cart({
          userId: userId,
          items: []
        });
        cart = await this.cartRepository.save(cart);
      }

      // Get cart items
      const items = await this.cartItemRepository.findByCartId(cart.id);
      cart.items = items;

      // Calculate total
      cart.total = items.reduce((total, item) => {
        return total + (item.unitPrice * item.quantity);
      }, 0);

      return cart;
    } catch (error) {
      console.error('Error getting cart:', error);
      throw error;
    }
  }

  async addToCart(userId, productData) {
    try {
      const { productId, productName, unitPrice, quantity = 1, specialInstructions } = productData;
      
      // Get or create cart
      let cart = await this.cartRepository.findByUserId(userId);
      if (!cart) {
        const Cart = require('../../domain/entities/cart-entity');
        cart = new Cart({ userId: userId });
        cart = await this.cartRepository.save(cart);
      }

      // Check if item already exists in cart
      const existingItems = await this.cartItemRepository.findByCartId(cart.id);
      const existingItem = existingItems.find(item => item.productId === productId);
      
      if (existingItem) {
        // Update quantity if item exists
        const updatedQuantity = existingItem.quantity + quantity;
        const CartItem = require('../../domain/entities/cart-item-entity');
        const updatedItem = new CartItem({
          id: existingItem.id,
          cartId: cart.id,
          productId: productId,
          quantity: updatedQuantity
        });
        return await this.cartItemRepository.update(updatedItem);
      } else {
        // Add new item to cart
        const CartItem = require('../../domain/entities/cart-item-entity');
        const newItem = new CartItem({
           cartId: cart.id,
      productId: productId,
      productName: productName, // THÊM
      unitPrice: unitPrice, // THÊM
      quantity: quantity,
      specialInstructions: specialInstructions // THÊM
        });
        return await this.cartItemRepository.save(newItem);
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
      throw error;
    }
  }

  async updateCartItem(userId, cartItemId, updates) {
    try {
      const cart = await this.cartRepository.findByUserId(userId);
      if (!cart) {
        throw new Error('Cart not found');
      }

      // Verify the cart item belongs to user's cart
      const cartItem = await this.cartItemRepository.findByCartId(cart.id);
      const targetItem = cartItem.find(item => item.id === cartItemId);
      
      if (!targetItem) {
        throw new Error('Cart item not found');
      }

      if (updates.quantity <= 0) {
        // Remove item if quantity is 0 or less
        return await this.removeFromCart(userId, cartItemId);
      }

      const CartItem = require('../../domain/entities/cart-item-entity');
      const updatedItem = new CartItem({
        ...targetItem,
        quantity: updates.quantity
      });

      return await this.cartItemRepository.update(updatedItem);
    } catch (error) {
      console.error('Error updating cart item:', error);
      throw error;
    }
  }

  async removeFromCart(userId, cartItemId) {
    try {
      const cart = await this.cartRepository.findByUserId(userId);
      if (!cart) {
        throw new Error('Cart not found');
      }

      // Verify the cart item belongs to user's cart
      const cartItems = await this.cartItemRepository.findByCartId(cart.id);
      const targetItem = cartItems.find(item => item.id === cartItemId);
      
      if (!targetItem) {
        throw new Error('Cart item not found');
      }

      await this.cartItemRepository.delete(cartItemId);
      
      return { message: 'Item removed from cart successfully' };
    } catch (error) {
      console.error('Error removing from cart:', error);
      throw error;
    }
  }

  async clearCart(userId) {
    try {
      const cart = await this.cartRepository.findByUserId(userId);
      if (!cart) {
        throw new Error('Cart not found');
      }

      await this.cartItemRepository.deleteByCartId(cart.id);
      
      return { message: 'Cart cleared successfully' };
    } catch (error) {
      console.error('Error clearing cart:', error);
      throw error;
    }
  }

  async getCartSummary(userId) {
    try {
      const cart = await this.getCart(userId);
      
      return {
        totalItems: cart.items.length,
        totalQuantity: cart.items.reduce((sum, item) => sum + item.quantity, 0),
        totalAmount: cart.total,
        items: cart.items
      };
    } catch (error) {
      console.error('Error getting cart summary:', error);
      throw error;
    }
  }
}

module.exports = CartService;