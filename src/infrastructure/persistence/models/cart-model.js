const { DataTypes } = require('sequelize');

const defineCartModel = (sequelize) => {
  return sequelize.define('Cart', {
    CartId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: 'CartId'
    },
    UserId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      field: 'UserId'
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
    tableName: 'Carts',
    timestamps: false,
    hooks: {
      beforeUpdate: (cart) => {
        cart.UpdatedAt = new Date();
      }
    }
  });
};

module.exports = { defineCartModel };