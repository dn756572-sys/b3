const sql = require('mssql');

class CartRepository {
  constructor(database) {
    this.database = database;
  }

  async findByUserId(userId) {
    try {
      const cartData = await this.cartModel.findOne({
        where: { UserId: userId },
        include: [{
          model: this.cartItemModel,
          as: 'items'
        }]
      });

      if (!cartData) {
        return null;
      }

      return this.toDomain(cartData);
    } catch (error) {
      throw new Error(`Failed to find cart: ${error.message}`);
    }
  }

  async save(cart) {
    const transaction = await this.cartModel.sequelize.transaction();
    
    try {
      // Save cart
      const cartData = await this.cartModel.create(this.toPersistence(cart), { transaction });

      // Save cart items
      if (cart.items && cart.items.length > 0) {
        const cartItemsData = cart.items.map(item => 
          this.cartItemToPersistence(item, cart.id)
        );
        await this.cartItemModel.bulkCreate(cartItemsData, { transaction });
      }

      await transaction.commit();
      return cart;
    } catch (error) {
      await transaction.rollback();
      throw new Error(`Failed to save cart: ${error.message}`);
    }
  }

  async update(cart) {
    const transaction = await this.cartModel.sequelize.transaction();
    
    try {
      // Update cart
      await this.cartModel.update(this.toPersistence(cart), {
        where: { CartId: cart.id },
        transaction
      });

      // Update cart items (delete and recreate)
      await this.cartItemModel.destroy({
        where: { CartId: cart.id },
        transaction
      });

      if (cart.items && cart.items.length > 0) {
        const cartItemsData = cart.items.map(item => 
          this.cartItemToPersistence(item, cart.id)
        );
        await this.cartItemModel.bulkCreate(cartItemsData, { transaction });
      }

      await transaction.commit();
      return cart;
    } catch (error) {
      await transaction.rollback();
      throw new Error(`Failed to update cart: ${error.message}`);
    }
  }

  async clearCart(userId) {
    const transaction = await this.cartModel.sequelize.transaction();
    
    try {
      const cart = await this.findByUserId(userId);
      if (!cart) {
        return true;
      }

      // Clear cart items
      await this.cartItemModel.destroy({
        where: { CartId: cart.id },
        transaction
      });

      // Update cart timestamp
      await this.cartModel.update(
        { UpdatedAt: new Date() },
        { where: { CartId: cart.id }, transaction }
      );

      await transaction.commit();
      return true;
    } catch (error) {
      await transaction.rollback();
      throw new Error(`Failed to clear cart: ${error.message}`);
    }
  }

  async delete(cartId) {
    try {
      const result = await this.cartModel.destroy({
        where: { CartId: cartId }
      });
      
      return result > 0;
    } catch (error) {
      throw new Error(`Failed to delete cart: ${error.message}`);
    }
  }

  toDomain(cartData) {
    const Cart = require('../domain/entities/cart-entity');
    
    const cart = new Cart({
      id: cartData.CartId,
      userId: cartData.UserId,
      createdAt: cartData.CreatedAt,
      updatedAt: cartData.UpdatedAt
    });

    // Add items to cart
    if (cartData.items && cartData.items.length > 0) {
      cartData.items.forEach(itemData => {
        const cartItem = this.cartItemToDomain(itemData);
        cart._items.push(cartItem);
      });
    }

    return cart;
  }

  toPersistence(cart) {
    return {
      CartId: cart.id,
      UserId: cart.userId,
      CreatedAt: cart.createdAt,
      UpdatedAt: cart.updatedAt
    };
  }

  cartItemToDomain(itemData) {
    const CartItem = require('../domain/entities/cart-item-entity');
    
    return new CartItem({
      id: itemData.CartItemId,
      cartId: itemData.CartId,
      productId: itemData.ProductId,
      quantity: itemData.Quantity,
      addedAt: itemData.AddedAt
    });
  }

  cartItemToPersistence(cartItem, cartId) {
    return {
      CartItemId: cartItem.id,
      CartId: cartId,
      ProductId: cartItem.productId,
      Quantity: cartItem.quantity,
      AddedAt: cartItem.addedAt
    };
  }
}

module.exports = CartRepository;