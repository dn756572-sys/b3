const { DataTypes } = require('sequelize');

const defineOrderModel = (sequelize) => {
  return sequelize.define('Order', {
    OrderId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: 'OrderId'
    },
    UserId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'UserId'
    },
    OrderNumber: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
      field: 'OrderNumber'
    },
    TotalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      field: 'TotalAmount'
    },
    Status: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'Pending',
      validate: {
        isIn: [['Pending', 'Confirmed', 'Preparing', 'Ready', 'OutForDelivery', 'Delivered', 'Cancelled']]
      },
      field: 'Status'
    },
    DeliveryAddress: {
      type: DataTypes.JSON,
      allowNull: false,
      field: 'DeliveryAddress'
    },
    CustomerNotes: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: 'CustomerNotes'
    },
    EstimatedDeliveryTime: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'EstimatedDeliveryTime'
    },
    ActualDeliveryTime: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'ActualDeliveryTime'
    },
    CreatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'CreatedAt'
    },
    UpdatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'UpdatedAt'
    }
  }, {
    tableName: 'Orders',
    timestamps: false,
    hooks: {
      beforeUpdate: (order) => {
        order.UpdatedAt = new Date();
      }
    }
  });
};

module.exports = { defineOrderModel };