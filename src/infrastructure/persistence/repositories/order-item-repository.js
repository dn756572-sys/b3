class OrderItemRepository {
  constructor(orderItemModel) {
    this.orderItemModel = orderItemModel;
  }

  async findByOrderId(orderId) {
    try {
      const itemsData = await this.orderItemModel.findAll({
        where: { OrderId: orderId }
      });

      return itemsData.map(itemData => this.toDomain(itemData));
    } catch (error) {
      throw new Error(`Failed to find order items: ${error.message}`);
    }
  }

  async findByProductId(productId) {
    try {
      const itemsData = await this.orderItemModel.findAll({
        where: { ProductId: productId }
      });

      return itemsData.map(itemData => this.toDomain(itemData));
    } catch (error) {
      throw new Error(`Failed to find order items by product: ${error.message}`);
    }
  }

  async save(orderItem, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      await this.orderItemModel.create(this.toPersistence(orderItem), options);
      return orderItem;
    } catch (error) {
      throw new Error(`Failed to save order item: ${error.message}`);
    }
  }

  async saveBatch(orderItems, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      const itemsData = orderItems.map(item => this.toPersistence(item));
      await this.orderItemModel.bulkCreate(itemsData, options);
      return orderItems;
    } catch (error) {
      throw new Error(`Failed to save order items batch: ${error.message}`);
    }
  }

  async update(orderItem, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      await this.orderItemModel.update(this.toPersistence(orderItem), {
        where: { OrderItemId: orderItem.id },
        ...options
      });
      return orderItem;
    } catch (error) {
      throw new Error(`Failed to update order item: ${error.message}`);
    }
  }

  async delete(orderItemId, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      const result = await this.orderItemModel.destroy({
        where: { OrderItemId: orderItemId },
        ...options
      });
      return result > 0;
    } catch (error) {
      throw new Error(`Failed to delete order item: ${error.message}`);
    }
  }

  async deleteByOrderId(orderId, transaction = null) {
    try {
      const options = transaction ? { transaction } : {};
      const result = await this.orderItemModel.destroy({
        where: { OrderId: orderId },
        ...options
      });
      return result;
    } catch (error) {
      throw new Error(`Failed to delete order items: ${error.message}`);
    }
  }

  toDomain(itemData) {
    const OrderItem = require('../domain/entities/order-item-entity');
    
    return new OrderItem({
      id: itemData.OrderItemId,
      orderId: itemData.OrderId,
      productId: itemData.ProductId,
      productName: itemData.ProductName,
      quantity: itemData.Quantity,
      unitPrice: parseFloat(itemData.UnitPrice),
      totalPrice: parseFloat(itemData.TotalPrice),
      specialInstructions: itemData.SpecialInstructions
    });
  }

  toPersistence(orderItem) {
    return {
      OrderItemId: orderItem.id,
      OrderId: orderItem.orderId,
      ProductId: orderItem.productId,
      ProductName: orderItem.productName,
      Quantity: orderItem.quantity,
      UnitPrice: orderItem.unitPrice,
      TotalPrice: orderItem.totalPrice,
      SpecialInstructions: orderItem.specialInstructions
    };
  }
}

module.exports = OrderItemRepository;