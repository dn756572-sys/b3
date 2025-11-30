class CartItemRepository {
  constructor(cartItemModel) {
    this.cartItemModel = cartItemModel;
  }

  async findByCartId(cartId) {
    try {
      const itemsData = await this.cartItemModel.findAll({
        where: { CartId: cartId }
      });

      return itemsData.map(itemData => this.toDomain(itemData));
    } catch (error) {
      throw new Error(`Failed to find cart items: ${error.message}`);
    }
  }

  async findByUserId(userId) {
    try {
      // This would require joining with Cart table
      const itemsData = await this.cartItemModel.findAll({
        include: [{
          model: this.cartItemModel.sequelize.models.Cart,
          where: { UserId: userId },
          attributes: []
        }]
      });

      return itemsData.map(itemData => this.toDomain(itemData));
    } catch (error) {
      throw new Error(`Failed to find cart items by user: ${error.message}`);
    }
  }

  async findByProductId(productId) {
    try {
      const itemsData = await this.cartItemModel.findAll({
        where: { ProductId: productId }
      });

      return itemsData.map(itemData => this.toDomain(itemData));
    } catch (error) {
      throw new Error(`Failed to find cart items by product: ${error.message}`);
    }
  }

  async save(cartItem, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      await this.cartItemModel.create(this.toPersistence(cartItem), options);
      return cartItem;
    } catch (error) {
      throw new Error(`Failed to save cart item: ${error.message}`);
    }
  }

  async saveBatch(cartItems, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      const itemsData = cartItems.map(item => this.toPersistence(item));
      await this.cartItemModel.bulkCreate(itemsData, options);
      return cartItems;
    } catch (error) {
      throw new Error(`Failed to save cart items batch: ${error.message}`);
    }
  }

  async update(cartItem, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      await this.cartItemModel.update(this.toPersistence(cartItem), {
        where: { CartItemId: cartItem.id },
        ...options
      });
      return cartItem;
    } catch (error) {
      throw new Error(`Failed to update cart item: ${error.message}`);
    }
  }

  async delete(cartItemId, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      const result = await this.cartItemModel.destroy({
        where: { CartItemId: cartItemId },
        ...options
      });
      return result > 0;
    } catch (error) {
      throw new Error(`Failed to delete cart item: ${error.message}`);
    }
  }

  async deleteByCartId(cartId, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      const result = await this.cartItemModel.destroy({
        where: { CartId: cartId },
        ...options
      });
      return result;
    } catch (error) {
      throw new Error(`Failed to delete cart items: ${error.message}`);
    }
  }

  async deleteByProductId(cartId, productId, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      const result = await this.cartItemModel.destroy({
        where: { 
          CartId: cartId,
          ProductId: productId 
        },
        ...options
      });
      return result > 0;
    } catch (error) {
      throw new Error(`Failed to delete cart item: ${error.message}`);
    }
  }

  toDomain(itemData) {
    const CartItem = require('../domain/entities/cart-item-entity');
    
    return new CartItem({
      id: itemData.CartItemId,
      cartId: itemData.CartId,
      productId: itemData.ProductId,
      quantity: itemData.Quantity,
      addedAt: itemData.AddedAt
    });
  }

  toPersistence(cartItem) {
    return {
      CartItemId: cartItem.id,
      CartId: cartItem.cartId,
      ProductId: cartItem.productId,
      Quantity: cartItem.quantity,
      AddedAt: cartItem.addedAt
    };
  }
}

module.exports = CartItemRepository;