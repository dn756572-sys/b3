const { DataTypes } = require('sequelize');

const defineOrderItemModel = (sequelize) => {
  return sequelize.define('OrderItem', {
    OrderItemId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: 'OrderItemId'
    },
    OrderId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Orders',
        key: 'OrderId'
      },
      field: 'OrderId'
    },
    ProductId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'ProductId'
    },
    ProductName: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: 'ProductName'
    },
    Quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'Quantity'
    },
    UnitPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      field: 'UnitPrice'
    },
    TotalPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      field: 'TotalPrice'
    },
    SpecialInstructions: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: 'SpecialInstructions'
    }
  }, {
    tableName: 'OrderItems',
    timestamps: false
  });
};

module.exports = { defineOrderItemModel };