const { DataTypes } = require('sequelize');

const defineCartItemModel = (sequelize) => {
  return sequelize.define('CartItem', {
    CartItemId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: 'CartItemId'
    },
    CartId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'Carts',
        key: 'CartId'
      },
      field: 'CartId'
    },
    ProductId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'ProductId'
    },
    Quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      field: 'Quantity'
    },
    AddedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: 'AddedAt'
    }
  }, {
    tableName: 'CartItems',
    timestamps: false
  });
};

module.exports = { defineCartItemModel };