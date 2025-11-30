const logger = require('../../infrastructure/logging/logger');
class CartController {
  constructor(cartService) {
    this.cartService = cartService;
  }

  async getCart(req, res) {
    try {
      const userId = req.user.id;
      const cart = await this.cartService.getCart(userId);
      
      res.json({
        success: true,
        data: cart
      });
    } catch (error) {
      console.error('Get cart error:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async addToCart(req, res) {
    try {
      const userId = req.user.id;
      const productData = req.body;

      const cart = await this.cartService.addToCart(userId, productData);
      
      res.json({
        success: true,
        message: 'Item added to cart successfully',
        data: cart
      });
    } catch (error) {
      console.error('Add to cart error:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async updateCartItem(req, res) {
    try {
      const userId = req.user.id;
      const { cartItemId } = req.params;
      const updates = req.body;

      const cart = await this.cartService.updateCartItem(userId, cartItemId, updates);
      
      res.json({
        success: true,
        message: 'Cart item updated successfully',
        data: cart
      });
    } catch (error) {
      console.error('Update cart item error:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async removeFromCart(req, res) {
    try {
      const userId = req.user.id;
      const { cartItemId } = req.params;

      const result = await this.cartService.removeFromCart(userId, cartItemId);
      
      res.json({
        success: true,
        message: 'Item removed from cart successfully',
        data: result
      });
    } catch (error) {
      console.error('Remove from cart error:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async clearCart(req, res) {
    try {
      const userId = req.user.id;

      const result = await this.cartService.clearCart(userId);
      
      res.json({
        success: true,
        message: 'Cart cleared successfully',
        data: result
      });
    } catch (error) {
      console.error('Clear cart error:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async getCartSummary(req, res) {
    try {
      const userId = req.user.id;
      const summary = await this.cartService.getCartSummary(userId);
      
      res.json({
        success: true,
        data: summary
      });
    } catch (error) {
      console.error('Get cart summary error:', error);
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = CartController;