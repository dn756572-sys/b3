const sql = require('mssql');
class OrderRepository {
  constructor(database) {
    this.database = database;
  }

  async findById(orderId) {
    try {
      const orderData = await this.orderModel.findByPk(orderId, {
        include: [{
          model: this.orderItemModel,
          as: 'items'
        }]
      });

      if (!orderData) {
        return null;
      }

      const Order = require('../domain/entities/order-entity');
      return this.toDomain(orderData);
    } catch (error) {
      throw new Error(`Failed to find order: ${error.message}`);
    }
  }

  async findByOrderNumber(orderNumber) {
    try {
      const orderData = await this.orderModel.findOne({
        where: { OrderNumber: orderNumber },
        include: [{
          model: this.orderItemModel,
          as: 'items'
        }]
      });

      if (!orderData) {
        return null;
      }

      return this.toDomain(orderData);
    } catch (error) {
      throw new Error(`Failed to find order: ${error.message}`);
    }
  }

  async findByUserId(userId, options = {}) {
    try {
      const { limit = 10, offset = 0, sortBy = 'CreatedAt', sortOrder = 'DESC' } = options;

      const ordersData = await this.orderModel.findAll({
        where: { UserId: userId },
        include: [{
          model: this.orderItemModel,
          as: 'items'
        }],
        limit,
        offset,
        order: [[sortBy, sortOrder]]
      });

      return ordersData.map(orderData => this.toDomain(orderData));
    } catch (error) {
      throw new Error(`Failed to find orders: ${error.message}`);
    }
  }

  async findByFilters(filters, options = {}) {
    try {
      const { limit = 10, offset = 0, sortBy = 'CreatedAt', sortOrder = 'DESC' } = options;
      
      const where = {};
      
      if (filters.userId) {
        where.UserId = filters.userId;
      }
      
      if (filters.status) {
        where.Status = filters.status;
      }
      
      if (filters.startDate || filters.endDate) {
        where.CreatedAt = {};
        if (filters.startDate) {
          where.CreatedAt[Op.gte] = filters.startDate;
        }
        if (filters.endDate) {
          where.CreatedAt[Op.lte] = filters.endDate;
        }
      }

      const ordersData = await this.orderModel.findAll({
        where,
        include: [{
          model: this.orderItemModel,
          as: 'items'
        }],
        limit,
        offset,
        order: [[sortBy, sortOrder]]
      });

      return ordersData.map(orderData => this.toDomain(orderData));
    } catch (error) {
      throw new Error(`Failed to find orders: ${error.message}`);
    }
  }

  async countByFilters(filters) {
    try {
      const where = {};
      
      if (filters.userId) {
        where.UserId = filters.userId;
      }
      
      if (filters.status) {
        where.Status = filters.status;
      }
      
      if (filters.startDate || filters.endDate) {
        where.CreatedAt = {};
        if (filters.startDate) {
          where.CreatedAt[Op.gte] = filters.startDate;
        }
        if (filters.endDate) {
          where.CreatedAt[Op.lte] = filters.endDate;
        }
      }

      return await this.orderModel.count({ where });
    } catch (error) {
      throw new Error(`Failed to count orders: ${error.message}`);
    }
  }

  async save(order) {
    const transaction = await this.orderModel.sequelize.transaction();
    
    try {
      // Save order
      const orderData = await this.orderModel.create(this.toPersistence(order), { transaction });

      // Save order items
      if (order.items && order.items.length > 0) {
        const orderItemsData = order.items.map(item => 
          this.orderItemToPersistence(item, order.id)
        );
        await this.orderItemModel.bulkCreate(orderItemsData, { transaction });
      }

      await transaction.commit();
      return order;
    } catch (error) {
      await transaction.rollback();
      throw new Error(`Failed to save order: ${error.message}`);
    }
  }

  async update(order) {
    const transaction = await this.orderModel.sequelize.transaction();
    
    try {
      // Update order
      await this.orderModel.update(this.toPersistence(order), {
        where: { OrderId: order.id },
        transaction
      });

      // Update order items (delete and recreate)
      await this.orderItemModel.destroy({
        where: { OrderId: order.id },
        transaction
      });

      if (order.items && order.items.length > 0) {
        const orderItemsData = order.items.map(item => 
          this.orderItemToPersistence(item, order.id)
        );
        await this.orderItemModel.bulkCreate(orderItemsData, { transaction });
      }

      await transaction.commit();
      return order;
    } catch (error) {
      await transaction.rollback();
      throw new Error(`Failed to update order: ${error.message}`);
    }
  }

  async delete(orderId) {
    try {
      const result = await this.orderModel.destroy({
        where: { OrderId: orderId }
      });
      
      return result > 0;
    } catch (error) {
      throw new Error(`Failed to delete order: ${error.message}`);
    }
  }

  toDomain(orderData) {
    const Order = require('../domain/entities/order-entity');
    
    return new Order({
      id: orderData.OrderId,
      userId: orderData.UserId,
      orderNumber: orderData.OrderNumber,
      totalAmount: parseFloat(orderData.TotalAmount),
      status: orderData.Status,
      deliveryAddress: orderData.DeliveryAddress,
      customerNotes: orderData.CustomerNotes,
      estimatedDeliveryTime: orderData.EstimatedDeliveryTime,
      actualDeliveryTime: orderData.ActualDeliveryTime,
      createdAt: orderData.CreatedAt,
      updatedAt: orderData.UpdatedAt,
      items: orderData.items ? orderData.items.map(item => this.orderItemToDomain(item)) : []
    });
  }

  toPersistence(order) {
    return {
      OrderId: order.id,
      UserId: order.userId,
      OrderNumber: order.orderNumber,
      TotalAmount: order.totalAmount,
      Status: order.status,
      DeliveryAddress: order.deliveryAddress,
      CustomerNotes: order.customerNotes,
      EstimatedDeliveryTime: order.estimatedDeliveryTime,
      ActualDeliveryTime: order.actualDeliveryTime,
      CreatedAt: order.createdAt,
      UpdatedAt: order.updatedAt
    };
  }

  orderItemToDomain(itemData) {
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

  orderItemToPersistence(orderItem, orderId) {
    return {
      OrderItemId: orderItem.id,
      OrderId: orderId,
      ProductId: orderItem.productId,
      ProductName: orderItem.productName,
      Quantity: orderItem.quantity,
      UnitPrice: orderItem.unitPrice,
      TotalPrice: orderItem.totalPrice,
      SpecialInstructions: orderItem.specialInstructions
    };
  }
}

module.exports = OrderRepository;