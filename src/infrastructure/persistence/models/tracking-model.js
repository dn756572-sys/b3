class TrackingModel {
  constructor(database) {
    this.database = database;
    this.tableName = 'OrderStatusHistory';
  }

  static fromDatabase(row) {
    if (!row) return null;
    
    return {
      historyId: row.HistoryId,
      orderId: row.OrderId,
      status: row.Status,
      statusChangedAt: row.StatusChangedAt,
      notes: row.Notes
    };
  }

  static toDatabase(tracking) {
    return {
      HistoryId: tracking.historyId,
      OrderId: tracking.orderId,
      Status: tracking.status,
      StatusChangedAt: tracking.statusChangedAt,
      Notes: tracking.notes
    };
  }

  async createTable() {
    const query = `
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='${this.tableName}' AND xtype='U')
      CREATE TABLE ${this.tableName} (
        HistoryId UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        OrderId UNIQUEIDENTIFIER NOT NULL,
        Status NVARCHAR(50) NOT NULL,
        StatusChangedAt DATETIME2 DEFAULT GETDATE(),
        Notes NVARCHAR(500),
        FOREIGN KEY (OrderId) REFERENCES Orders(OrderId) ON DELETE CASCADE
      )
    `;
    
    await this.database.query(query);
  }

  async createIndexes() {
    const indexes = [
      `CREATE INDEX IX_OrderStatusHistory_OrderId ON ${this.tableName}(OrderId)`,
      `CREATE INDEX IX_OrderStatusHistory_StatusChangedAt ON ${this.tableName}(StatusChangedAt)`
    ];

    for (const indexQuery of indexes) {
      try {
        await this.database.query(indexQuery);
      } catch (error) {
        // Index might already exist
        console.log('Index creation skipped (might already exist):', error.message);
      }
    }
  }
}

module.exports = TrackingModel;