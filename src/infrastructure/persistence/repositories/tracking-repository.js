
const sql = require('mssql');

class TrackingRepository {
  constructor(database) {
    this.database = database;
  }

  async findByOrderId(orderId) {
    try {
      const query = 'SELECT * FROM OrderStatusHistory WHERE OrderId = @orderId ORDER BY StatusChangedAt DESC';
      const result = await this.database.query(query, { orderId });
      return result.recordset;
    } catch (error) {
      console.error('Error finding tracking by order ID:', error);
      throw error;
    }
  }

  async createTrackingHistory(trackingData) {
    try {
      const { orderId, status, notes = null } = trackingData;
      const query = `
        INSERT INTO OrderStatusHistory (OrderId, Status, Notes) 
        OUTPUT INSERTED.* 
        VALUES (@orderId, @status, @notes)
      `;
      const result = await this.database.query(query, { 
        orderId, 
        status, 
        notes 
      });
      return result.recordset[0];
    } catch (error) {
      console.error('Error creating tracking history:', error);
      throw error;
    }
  }

  async getCurrentStatus(orderId) {
    try {
      const query = `
        SELECT TOP 1 * FROM OrderStatusHistory 
        WHERE OrderId = @orderId 
        ORDER BY StatusChangedAt DESC
      `;
      const result = await this.database.query(query, { orderId });
      return result.recordset[0] || null;
    } catch (error) {
      console.error('Error getting current status:', error);
      throw error;
    }
  }

  async getOrderTrackingHistory(orderId) {
    try {
      const query = `
        SELECT * FROM OrderStatusHistory 
        WHERE OrderId = @orderId 
        ORDER BY StatusChangedAt ASC
      `;
      const result = await this.database.query(query, { orderId });
      return result.recordset;
    } catch (error) {
      console.error('Error getting order tracking history:', error);
      throw error;
    }
  }
}

module.exports = TrackingRepository;